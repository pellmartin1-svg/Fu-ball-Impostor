import { Alert, Platform } from 'react-native';

/**
 * Bestätigungsdialog, der auf iOS/Android und im Browser funktioniert.
 * (Alert.alert ist in react-native-web eine leere Funktion.)
 */
export function confirmAction(opts: {
  title: string;
  message: string;
  confirmText: string;
  cancelText: string;
  onConfirm: () => void;
}) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${opts.title}\n\n${opts.message}`)) opts.onConfirm();
    return;
  }
  Alert.alert(opts.title, opts.message, [
    { text: opts.cancelText, style: 'cancel' },
    { text: opts.confirmText, style: 'destructive', onPress: opts.onConfirm },
  ]);
}
