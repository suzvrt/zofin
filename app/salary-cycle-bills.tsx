import { Redirect } from 'expo-router';

/** Rota legada — obrigações do ciclo ficam na aba Compromissos. */
export default function SalaryCycleBillsRedirect() {
  return <Redirect href="/(tabs)/bills" />;
}
