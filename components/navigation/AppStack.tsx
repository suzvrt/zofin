import { createStackNavigator } from '@react-navigation/stack';
import { withLayoutContext } from 'expo-router';

const { Navigator } = createStackNavigator();

/** Expo Router stack backed by @react-navigation/stack (avoids native-stack pop blank frame). */
export const AppStack = withLayoutContext(Navigator);
