# Plano — Splash screen moderna e animada

> Status: proposta para implementação
> Stack relevante: Expo SDK 54 · `expo-splash-screen ~31` · `react-native-reanimated ~4.1` · `expo-image ~3` · React Compiler ligado
> Docs oficiais consultadas: https://docs.expo.dev/versions/v54.0.0/sdk/splash-screen/

---

## 1. Problema atual

Hoje a inicialização passa por três camadas visuais em sequência, e o resultado é o "flash" desagradável que você descreveu (**tela escura → quadrado branco com ícone → app**):

| # | Camada | O que mostra | Por quê |
|---|--------|--------------|---------|
| 1 | Splash de sistema (Android 12+) | Fundo **escuro** (`#0F1115`) + ícone | Obrigatória do SO; herda `expo.backgroundColor` / `android.backgroundColor` |
| 2 | `expo-splash-screen` | Fundo **branco** (`#ffffff`) + `splash-icon.png` (200px, `contain`) | `app.json` → plugin `expo-splash-screen` com `backgroundColor: "#ffffff"` |
| 3 | App / tela de bloqueio | Fundo escuro do tema | `_layout.tsx` + `AppLockGate` |

### Causas-raiz

1. **Descasamento de cor.** O app é dark-only (`userInterfaceStyle: "dark"`, `backgroundColor: "#0F1115"`), mas a splash do `expo-splash-screen` usa fundo **branco**. O olho percebe escuro → branco → escuro.

   ```42:49:app.json
         "expo-splash-screen",
         {
           "image": "./assets/images/splash-icon.png",
           "imageWidth": 200,
           "resizeMode": "contain",
           "backgroundColor": "#ffffff",
           "dark": {
             "backgroundColor": "#000000"
           }
   ```

   Repare ainda que o `dark.backgroundColor` é `#000000`, e não `#0F1115` — então mesmo em dark mode há um terceiro tom de "preto" diferente do app.

2. **Saída sem animação.** O `AppLockProvider` controla a splash manualmente (`preventAutoHideAsync` → bootstrap → `hideAsync`), mas nunca chama `SplashScreen.setOptions({ fade: true })`. A splash some "seca".

   ```119:164:providers/AppLockProvider.tsx
       void (async () => {
         try {
           await SplashScreen.preventAutoHideAsync();
         } catch {
           /* splash may already be hidden */
         }
         // ...bootstrap (biometria, lock state)...
         try {
           await SplashScreen.hideAsync();
         } catch {
           /* ignore */
         }
       })();
   ```

---

## 2. "Dá pra remover a splash?" — análise crítica

Você sugeriu remover a splash. Vale ser direto: **não é possível remover de verdade no Android 12+ nem no iOS.**

- **Android 12+** força uma splash de sistema (`SplashScreen` API do próprio SO) em todo cold start. O máximo que conseguimos é torná-la **discreta e contínua** com o resto do app.
- **iOS** exige uma launch screen estática (storyboard). Sem ela, a App Store reprova o build.
- A partir do **SDK 52**, o `expo-splash-screen` se apoia justamente nessas APIs nativas. Não há um "off".

> Conclusão: "remover" na prática significa **fazer a splash desaparecer aos olhos do usuário** — fundo idêntico ao app e transição suave, sem flash. É exatamente o que o plano abaixo entrega. Não vamos gastar esforço tentando desligar algo que o SO impõe.

Além disso, há um motivo de produto para **manter** uma splash curta: o app faz bootstrap real no cold start (abre SQLite, `seedDefaultCategories`, checa biometria/lock em `AppLockProvider`, `syncPayables`). Sem uma splash, o usuário veria uma tela vazia/preta durante esse trabalho. A splash cobre essa janela — então a meta certa é **deixá-la bonita e curta**, não removê-la.

---

## 3. Opções avaliadas

| Opção | Esforço | Resultado | Veredito |
|-------|---------|-----------|----------|
| **A. Só ajustar cor + fade** | Baixo | Sem flash branco; saída suave. Mas sem "personalidade"/animação de marca | Base obrigatória |
| **B. Splash animada custom (overlay React)** | Médio | Transição contínua native → overlay idêntico → animação de marca (scale/fade/glow) → app | **Recomendado** |
| **C. Remover a splash** | — | Inviável (ver §2) | Descartado |

**Recomendação: A + B em fases.** A Fase 1 (Opção A) já resolve 80% da queixa com risco quase zero. A Fase 2 (Opção B) adiciona a animação moderna que você quer.

---

## 4. Fase 1 — Eliminar o flash (quick win, baixo risco)

Objetivo: que as três camadas tenham **o mesmo fundo** e a saída seja em fade. Sem isso, qualquer animação na Fase 2 ainda terá "borda" visível.

### 4.1 Alinhar a cor da splash ao app (`app.json`)

```jsonc
[
  "expo-splash-screen",
  {
    "image": "./assets/images/splash-icon.png",
    "imageWidth": 180,
    "resizeMode": "contain",
    "backgroundColor": "#0F1115",   // era #ffffff — agora = colors.background
    "dark": {
      "backgroundColor": "#0F1115"  // era #000000 — manter idêntico (app é dark-only)
    }
  }
]
```

- `backgroundColor` passa a ser **exatamente** `colors.background` de `constants/theme.ts` (`#0F1115`).
- `imageWidth` reduzido de 200 → 180 deixa o ícone mais "respirável" (ajuste fino, opcional).
- Como o app é dark-only (`userInterfaceStyle: "dark"`), os dois fundos devem ser iguais — não há tema claro a servir.

> ⚠️ Mudança em `app.json` exige **rebuild nativo** (prebuild + dev client / release). Não reflete em hot reload nem no Expo Go.

### 4.2 Ativar fade de saída

No `app/_layout.tsx`, em escopo de módulo (fora do componente), conforme a doc oficial:

```tsx
import * as SplashScreen from 'expo-splash-screen';

SplashScreen.setOptions({
  duration: 300,
  fade: true,
});
```

> ⚠️ Pela doc do SDK 54, o `fade` do `setOptions` é **suportado só no iOS**. No Android, a transição suave virá da Fase 2 (overlay animado em JS). Manter mesmo assim, pois melhora o iOS de graça.

### 4.3 Validação da Fase 1

- Cold start em **release build** (Expo Go mostra só o ícone — ver §7).
- Conferir que não há mais nenhum frame branco entre o ícone e o app/lock.

---

## 5. Fase 2 — Splash animada custom (recomendada)

A técnica moderna (e a que a Expo recomenda no exemplo oficial `with-splash-screen`): manter a splash nativa parada, montar **por cima** um overlay React **idêntico** a ela (mesmo fundo, mesmo ícone na mesma posição), esconder a nativa por baixo (sem flash, pois o overlay é igual) e então **animar o overlay saindo**. O usuário só percebe a animação — nunca a troca de camadas.

### 5.1 Arquitetura proposta

```
app/_layout.tsx
  SplashScreen.preventAutoHideAsync()      // escopo de módulo
  SplashScreen.setOptions({ fade: true })  // iOS

  <AppThemeProvider>
    <RootLayoutBody>
      ... providers ...
      <AppStack/>            // app real, já montado por baixo
      <AppLockGate/>
    </RootLayoutBody>
    <AnimatedSplash />       // overlay por cima de tudo; se auto-desmonta
  </AppThemeProvider>
```

- O app real é montado **por baixo** desde o início (não bloqueamos a árvore com `return null`). Assim, quando a splash anima saindo, o conteúdo já está pronto — zero tela preta.
- `<AnimatedSplash />` cobre a tela inteira com `position: absolute` + `zIndex` alto, espelhando a splash nativa.

### 5.2 Sinal de "pronto"

Hoje quem decide o fim do boot é o `AppLockProvider` (ele faz `hideAsync()` ao terminar). Precisamos transformar isso num **sinal compartilhado** que o `AnimatedSplash` observa, em vez de o provider esconder a splash direto.

Proposta: um store mínimo (sem dependência nova) — por exemplo `services/app-bootstrap.ts`:

```ts
// services/app-bootstrap.ts
let ready = false;
const listeners = new Set<() => void>();

export function markAppReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

export function subscribeAppReady(cb: () => void) {
  if (ready) cb();
  else listeners.add(cb);
  return () => listeners.delete(cb);
}
```

Mudanças no `AppLockProvider`:
- **Remover** `preventAutoHideAsync()` e `hideAsync()` de dentro do provider (passam a ser responsabilidade do `_layout` + `AnimatedSplash`).
- Ao final do bootstrap (após resolver `phase`/biometria), chamar `markAppReady()`.

> Isso mantém a regra atual: a splash só sai quando o estado de bloqueio já está resolvido — evitando o "pisca" da home antes da tela de PIN aparecer.

### 5.3 Componente `AnimatedSplash`

`components/splash/AnimatedSplash.tsx` (novo). Usa **Reanimated 4** (já no projeto) e tokens de `constants/theme.ts` + `constants/animation.ts` — nada de hex hardcoded.

```tsx
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  withSequence,
  runOnJS,
  Easing,
} from 'react-native-reanimated';
import * as SplashScreen from 'expo-splash-screen';

import { colors } from '@/constants/theme';
import { subscribeAppReady } from '@/services/app-bootstrap';

const SPLASH_ICON = require('@/assets/images/splash-icon.png');
const ICON_WIDTH = 180; // == imageWidth do app.json (manter em sincronia)

export function AnimatedSplash() {
  const [hidden, setHidden] = useState(false);

  // overlay e ícone começam visíveis, espelhando a splash nativa
  const overlayOpacity = useSharedValue(1);
  const iconScale = useSharedValue(1);
  const iconOpacity = useSharedValue(1);

  useEffect(() => {
    let unsub = () => {};

    async function run() {
      // overlay já está desenhado idêntico à splash nativa → seguro esconder a nativa
      try {
        await SplashScreen.hideAsync();
      } catch {}

      unsub = subscribeAppReady(() => {
        // animação de marca: leve "respiro" no ícone, depois fade do overlay
        iconScale.value = withSequence(
          withTiming(1.06, { duration: 180, easing: Easing.out(Easing.quad) }),
          withTiming(0.92, { duration: 260, easing: Easing.in(Easing.quad) }),
        );
        iconOpacity.value = withTiming(0, { duration: 260 });
        overlayOpacity.value = withTiming(
          0,
          { duration: 320, easing: Easing.inOut(Easing.quad) },
          (finished) => {
            if (finished) runOnJS(setHidden)(true);
          },
        );
      });
    }

    run();
    return () => unsub();
  }, [iconOpacity, iconScale, overlayOpacity]);

  const overlayStyle = useAnimatedStyle(() => ({ opacity: overlayOpacity.value }));
  const iconStyle = useAnimatedStyle(() => ({
    opacity: iconOpacity.value,
    transform: [{ scale: iconScale.value }],
  }));

  if (hidden) return null;

  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, styles.overlay, overlayStyle]}
    >
      <Animated.View style={iconStyle}>
        <Image source={SPLASH_ICON} style={styles.icon} contentFit="contain" />
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    backgroundColor: colors.background, // #0F1115, igual à splash nativa
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  icon: { width: ICON_WIDTH, height: ICON_WIDTH },
});
```

**Pontos de atenção:**
- O `backgroundColor`, o ícone e o `width` do overlay **têm que bater** com `app.json` (cor `#0F1115`, `splash-icon.png`, `180px`). Qualquer diferença reintroduz um "pulo"/flash no `hideAsync()`.
- `pointerEvents="none"` para o overlay nunca bloquear toques caso a animação atrase.
- `expo-image` (já no projeto) para o ícone — cache e decode melhores que `Image` puro.
- A animação proposta é discreta (respiro + fade, ~320 ms). Dá pra incrementar com um **glow** sutil usando `colors.primary` (`#0EFFEE`) atrás do ícone, se quiser mais "marca" — opcional, fica como item B-extra.

### 5.4 Montagem no `_layout.tsx`

```tsx
import * as SplashScreen from 'expo-splash-screen';
import { AnimatedSplash } from '@/components/splash/AnimatedSplash';

SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ fade: true, duration: 300 }); // iOS

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <RootLayoutBody />
      <AnimatedSplash />
    </AppThemeProvider>
  );
}
```

> `AnimatedSplash` deve ficar **fora** do `RootLayoutBody`/`SafeAreaProvider` ou pelo menos no topo da stack visual, cobrindo inclusive a `StatusBar` e a tela de bloqueio durante a animação.

---

## 6. Alinhamento com o style system

| Token | Origem | Uso na splash |
|-------|--------|---------------|
| `colors.background` (`#0F1115`) | `constants/theme.ts` | Fundo da splash nativa **e** do overlay |
| `colors.primary` (`#0EFFEE`) | `constants/theme.ts` | (Opcional) glow/accent atrás do ícone |
| `TIMING.gentle` / `Easing` | `constants/animation.ts` | Curvas das animações (reusar em vez de números mágicos) |

> Regra do `UI-CATALOG.md`: **cores/espaçamento vêm de `constants/theme.ts`, nunca hardcoded.** A única exceção justificável é o `app.json` (que não importa TS) — por isso o valor `#0F1115` aparece literal lá, e devemos comentar que ele espelha `colors.background`.

Sugestão: extrair as durações para `constants/animation.ts` (ex.: um bloco `SPLASH = { iconIn: 180, iconOut: 260, overlayOut: 320 }`) para manter o sistema de animação centralizado.

---

## 7. Testes e limitações (importante)

- **Expo Go não serve para validar.** Desde o SDK 52, o Expo Go mostra apenas o ícone do app, não a splash configurada. **Testar sempre em dev client ou release build.**
- **Dev build não reflete tudo.** Alguns props da splash só aparecem 100% no **release build** — é o teste final obrigatório (a própria doc da Expo alerta sobre isso).
- Mudanças em `app.json` (cor, imageWidth) exigem **prebuild + rebuild nativo** (`npm run android:rebuild` / `expo run:ios`).
- Testar cold start (app morto), não só warm start.
- Conferir a transição **para a tela de bloqueio** (PIN/biometria) com lock ativado — o fundo do `AppLockGate` precisa ser `#0F1115` para a animação não revelar borda.

---

## 8. Plano de execução (checklist)

### Fase 1 — base (sem flash)
- [ ] `app.json`: `backgroundColor` e `dark.backgroundColor` → `#0F1115`; `imageWidth` → 180
- [ ] `_layout.tsx`: `SplashScreen.setOptions({ fade: true, duration: 300 })` em escopo de módulo
- [ ] Rebuild nativo + teste em release; confirmar ausência de frame branco

### Fase 2 — animação custom
- [ ] Criar `services/app-bootstrap.ts` (`markAppReady` / `subscribeAppReady`)
- [ ] `AppLockProvider`: remover `preventAutoHideAsync`/`hideAsync`; chamar `markAppReady()` ao fim do bootstrap
- [ ] `_layout.tsx`: `preventAutoHideAsync()` em escopo de módulo + montar `<AnimatedSplash />`
- [ ] Criar `components/splash/AnimatedSplash.tsx` (Reanimated 4 + `expo-image`)
- [ ] (Opcional) mover durações para `constants/animation.ts` (`SPLASH`)
- [ ] (Opcional) glow com `colors.primary` atrás do ícone
- [ ] Testar cold start em release: native → overlay → animação → app **e** → tela de bloqueio

### Critério de aceite
- Nenhum frame branco/preto-divergente em todo o cold start.
- Transição contínua e animada (sem "pulo" do ícone) em Android **e** iOS, em release build.
- Tela de bloqueio aparece sem flash quando o lock está ativo.

---

## 9. Riscos e mitigações

| Risco | Mitigação |
|-------|-----------|
| Overlay diferente da splash nativa → "pulo" no `hideAsync` | Manter cor/ícone/tamanho em sincronia rígida com `app.json`; documentar `ICON_WIDTH` |
| Bootstrap longo → splash "presa" | Já é coberto pela queixa de UX; manter bootstrap enxuto e `markAppReady()` o quanto antes (objetivo da doc oficial: esconder a splash o mais cedo possível) |
| Mudança no `AppLockProvider` quebrar o gating de PIN | Preservar a ordem: só `markAppReady()` **depois** de resolver `phase`; testar com lock ligado/desligado |
| Esquecer que `fade` é só iOS | Animação real no Android vem do overlay (Fase 2), não do `setOptions` |
```
