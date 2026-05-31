import React from 'react';
import { Redirect } from 'expo-router';

/** @deprecated Use /cycle-settings */
export default function SalaryCycleSettingsRedirect() {
  return <Redirect href="/cycle-settings" />;
}
