import Constants from 'expo-constants';
import { useState } from 'react';
import { View } from 'react-native';

import { Button, Chip, Field, Txt } from '@/components/kit';
import { showToast } from '@/components/toast';
import { RowDir, Spacing, themed } from '@/constants/theme';
import { FEEDBACK_KINDS, MAX_FEEDBACK_LENGTH, feedbackProblem, readyFeedback, type FeedbackKind } from '@/domain/feedback';
import { isSyncConfigured, sendFeedback } from '@/sync/sync';

/** A note to whoever looks after the app: a problem, an idea or a question. */
export function SupportBlock() {
  const styles = useStyles();
  const [kind, setKind] = useState<FeedbackKind>('bug');
  const [message, setMessage] = useState('');
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState('');

  if (!isSyncConfigured()) return null;

  const handleSend = async (): Promise<void> => {
    const problem = feedbackProblem(message);
    if (problem !== null) return setError(problem);
    setIsBusy(true);
    setError('');
    try {
      await sendFeedback(readyFeedback(kind, message), Constants.expoConfig?.version ?? '');
      setMessage('');
      showToast('وصلت رسالتك، شكرًا');
    } catch (caught: unknown) {
      setError(caught instanceof Error ? caught.message : 'حصل خطأ غير متوقع');
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={styles.block}>
      <Txt kind="title">كلّمنا</Txt>
      <Txt>لو في مشكلة أو اقتراح أو سؤال، اكتبه هنا ويوصل لصاحب التطبيق.</Txt>
      <View style={styles.chips}>
        {FEEDBACK_KINDS.map((entry) => (
          <Chip key={entry.kind} label={entry.label} selected={kind === entry.kind} onPress={() => setKind(entry.kind)} />
        ))}
      </View>
      <Field
        label="رسالتك"
        value={message}
        onChangeText={setMessage}
        multiline
        maxLength={MAX_FEEDBACK_LENGTH}
      />
      <Txt kind="label">ما تكتبش فيها كلمة سر أو بيانات بنك. بنبعت رقم نسخة التطبيق مع الرسالة، من غير أي بيانات تانية عنك.</Txt>
      {error !== '' && (
        <Txt kind="label" tone="over">
          {error}
        </Txt>
      )}
      <Button kind="primary" label={isBusy ? 'بيبعت…' : 'ابعت'} disabled={isBusy || message.trim() === ''} onPress={() => void handleSend()} />
    </View>
  );
}

const useStyles = themed(() => ({
  block: { gap: Spacing.three },
  chips: { flexDirection: RowDir, flexWrap: 'wrap', gap: Spacing.two },
}));
