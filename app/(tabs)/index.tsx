import { fetch } from 'expo/fetch';
import * as Haptics from 'expo-haptics';
import { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  type TextStyle,
  type ViewStyle,
  useColorScheme,
} from 'react-native';

const ENDPOINT = 'https://httpbin.proxyman.app/anything';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

type RequestAction = {
  label: string;
  method: HttpMethod;
  sendsJson?: boolean;
  accent: string;
};

const REQUEST_ACTIONS: RequestAction[] = [
  { label: 'GET', method: 'GET', accent: '#2563eb' },
  { label: 'POST JSON', method: 'POST', sendsJson: true, accent: '#059669' },
  { label: 'PUT JSON', method: 'PUT', sendsJson: true, accent: '#d97706' },
  { label: 'PATCH JSON', method: 'PATCH', sendsJson: true, accent: '#7c3aed' },
  { label: 'DELETE', method: 'DELETE', accent: '#dc2626' },
];

function buildPayload(method: HttpMethod) {
  return {
    client: 'Expo SDK 54',
    message: `Hello from ${method}`,
    sentAt: new Date().toISOString(),
  };
}

function formatResponseBody(body: string) {
  if (!body) {
    return '(empty response body)';
  }

  try {
    return JSON.stringify(JSON.parse(body), null, 2);
  } catch {
    return body;
  }
}

export default function HomeScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme === 'dark';
  const [logs, setLogs] = useState<string[]>([
    'Tap a request button to send a call to httpbin.proxyman.app.',
  ]);
  const [runningLabel, setRunningLabel] = useState<string | null>(null);
  const [lastStatus, setLastStatus] = useState('Idle');

  const colors = useMemo(
    () => ({
      background: isDark ? '#0f1419' : '#f7f9fc',
      surface: isDark ? '#171d24' : '#ffffff',
      border: isDark ? '#2a3441' : '#dfe6ef',
      text: isDark ? '#edf2f7' : '#111827',
      muted: isDark ? '#a8b3c2' : '#5f6b7a',
      consoleBackground: isDark ? '#08111c' : '#111827',
      consoleText: '#d1fae5',
    }),
    [isDark]
  );

  const runRequest = async (action: RequestAction) => {
    const startedAt = Date.now();
    const payload = action.sendsJson ? buildPayload(action.method) : undefined;
    const requestOptions: NonNullable<Parameters<typeof fetch>[1]> = {
      method: action.method,
      headers: {
        Accept: 'application/json',
        ...(payload ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(payload ? { body: JSON.stringify(payload) } : {}),
    };

    setRunningLabel(action.label);
    setLastStatus(`${action.label} running`);

    if (process.env.EXPO_OS === 'ios') {
      await Haptics.selectionAsync();
    }

    try {
      const response = await fetch(ENDPOINT, requestOptions);
      const body = await response.text();
      const formattedBody = formatResponseBody(body);
      const duration = Date.now() - startedAt;
      const statusText = response.statusText ? ` ${response.statusText}` : '';
      const nextLog = [
        `[${new Date().toLocaleTimeString()}] ${action.label}`,
        `${response.status}${statusText} in ${duration}ms`,
        formattedBody,
      ].join('\n\n');

      console.log(formattedBody);
      setLastStatus(`${response.status}${statusText} · ${duration}ms`);
      setLogs((currentLogs) => [nextLog, ...currentLogs].slice(0, 8));
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Unknown request error';
      const nextLog = [
        `[${new Date().toLocaleTimeString()}] ${action.label}`,
        'Request failed',
        message,
      ].join('\n\n');

      console.error(message);
      setLastStatus('Request failed');
      setLogs((currentLogs) => [nextLog, ...currentLogs].slice(0, 8));
    } finally {
      setRunningLabel(null);
    }
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={[styles.screen, { backgroundColor: colors.background }]}
      contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text selectable style={[styles.eyebrow, { color: colors.muted }]}>
          https://httpbin.proxyman.app/anything
        </Text>
        <Text style={[styles.title, { color: colors.text }]}>Request Console</Text>
        <Text selectable style={[styles.subtitle, { color: colors.muted }]}>
          Send common HTTPS methods and inspect the response body directly on screen.
        </Text>
      </View>

      <View style={styles.buttonGrid}>
        {REQUEST_ACTIONS.map((action) => {
          const isRunning = runningLabel === action.label;

          return (
            <Pressable
              key={action.label}
              accessibilityRole="button"
              disabled={runningLabel !== null}
              onPress={() => runRequest(action)}
              style={({ pressed }) => [
                styles.requestButton,
                {
                  backgroundColor: isRunning ? action.accent : colors.surface,
                  borderColor: isRunning ? action.accent : colors.border,
                  opacity: runningLabel !== null && !isRunning ? 0.55 : pressed ? 0.82 : 1,
                },
              ]}>
              {isRunning ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <Text style={[styles.methodBadge, { color: action.accent }]}>{action.method}</Text>
              )}
              <View style={styles.buttonTextGroup}>
                <Text
                  style={[
                    styles.buttonLabel,
                    {
                      color: isRunning ? '#ffffff' : colors.text,
                    },
                  ]}>
                  {action.label}
                </Text>
                <Text
                  style={[
                    styles.buttonHint,
                    {
                      color: isRunning ? '#e5e7eb' : colors.muted,
                    },
                  ]}>
                  {action.sendsJson ? 'with JSON body' : 'no body'}
                </Text>
              </View>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.statusRow}>
        <View>
          <Text style={[styles.statusLabel, { color: colors.muted }]}>Status</Text>
          <Text selectable style={[styles.statusValue, { color: colors.text }]}>
            {lastStatus}
          </Text>
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            setLogs(['Console cleared.']);
            setLastStatus('Idle');
          }}
          style={({ pressed }) => [
            styles.clearButton,
            {
              borderColor: colors.border,
              opacity: pressed ? 0.72 : 1,
            },
          ]}>
          <Text style={[styles.clearButtonText, { color: colors.text }]}>Clear</Text>
        </Pressable>
      </View>

      <View style={[styles.console, { backgroundColor: colors.consoleBackground }]}>
        <Text selectable style={[styles.consoleText, { color: colors.consoleText }]}>
          {logs.join('\n\n' + '-'.repeat(44) + '\n\n')}
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: 24,
    padding: 20,
    paddingBottom: 36,
  },
  header: {
    gap: 8,
  },
  eyebrow: {
    fontSize: 13,
    fontWeight: '600',
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    lineHeight: 40,
  },
  subtitle: {
    fontSize: 16,
    lineHeight: 23,
  },
  buttonGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  requestButton: {
    minHeight: 86,
    minWidth: 152,
    flexBasis: '47%',
    flexGrow: 1,
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  methodBadge: {
    minWidth: 52,
    fontSize: 13,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  buttonTextGroup: {
    flex: 1,
    gap: 2,
  },
  buttonLabel: {
    fontSize: 16,
    fontWeight: '700',
  },
  buttonHint: {
    fontSize: 13,
    lineHeight: 18,
  },
  statusRow: {
    minHeight: 72,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 16,
  },
  statusLabel: {
    fontSize: 12,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  statusValue: {
    marginTop: 3,
    fontSize: 18,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  clearButton: {
    minHeight: 44,
    minWidth: 84,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 16,
  },
  clearButtonText: {
    fontSize: 15,
    fontWeight: '700',
  },
  console: {
    minHeight: 320,
    borderRadius: 8,
    padding: 16,
  },
  consoleText: {
    fontFamily: 'Menlo',
    fontSize: 12,
    lineHeight: 18,
  },
} satisfies Record<string, TextStyle | ViewStyle>);
