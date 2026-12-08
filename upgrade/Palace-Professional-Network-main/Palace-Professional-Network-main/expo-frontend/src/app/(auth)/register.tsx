import { zodResolver } from '@hookform/resolvers/zod';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Pressable, Text, View } from 'react-native';
import { useCSSVariable } from 'uniwind';

import { AuthShell } from '@/components/auth-shell';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PinInput, type PinInputHandle } from '@/components/ui/pin-input';
import { TextField } from '@/components/ui/text-field';
import { authApi, MAX_UPLOAD_BYTES } from '@/lib/api/endpoints';
import type { LocalFile } from '@/lib/api/types';
import { registerSchema, type RegisterValues } from '@/lib/validation';

const backToSignIn = () => (router.canGoBack() ? router.back() : router.replace('/sign-in'));

export default function RegisterScreen() {
  // From sign-in, when the number they tried isn't registered yet.
  const params = useLocalSearchParams<{ phoneNumber?: string; notRegistered?: string }>();
  const [error, setError] = useState<string | null>(null);
  const [proof, setProof] = useState<LocalFile | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState<string | null>(null);
  const pinRef = useRef<PinInputHandle>(null);
  const confirmRef = useRef<PinInputHandle>(null);

  const {
    control,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      phoneNumber: params.phoneNumber ?? '',
      fullName: '',
      zone: '',
      department: '',
      pin: '',
      confirmPin: '',
    },
  });

  const pickProof = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });
    const asset = result.canceled ? null : result.assets[0];
    if (!asset) return;
    if (asset.size && asset.size > MAX_UPLOAD_BYTES) {
      setProofError('The file must be 15 MB or smaller.');
      return;
    }
    setProofError(null);
    setProof({ uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? 'application/pdf' });
  };

  // Built on each press: the callbacks reach for the PIN boxes' refs.
  const onSubmit = () =>
    handleSubmit(
      async ({ phoneNumber, fullName, zone, department, pin }) => {
        if (!proof) {
          setProofError('Attach your proof of discipleship classes.');
          return;
        }
        setError(null);
        try {
          const result = await authApi.register({ phoneNumber, pin, fullName, zone, department }, proof);
          setSubmitted(result.message);
        } catch (e) {
          setError((e as Error).message);
        }
      },
      (invalid) => {
        if (!proof) setProofError('Attach your proof of discipleship classes.');
        if (invalid.pin) pinRef.current?.shake();
        else if (invalid.confirmPin) confirmRef.current?.shake();
      },
    )();

  if (submitted) return <Submitted message={submitted} />;

  return (
    <AuthShell subtitle="Create your account" error={error}>
      {params.notRegistered === '1' ? (
        <View
          className="gap-1 rounded-xl border border-primary-soft bg-surface p-4"
          accessibilityLiveRegion="polite">
          <Text accessibilityRole="header" className="text-base font-semibold text-foreground">
            You’re not registered yet
          </Text>
          <Text className="text-sm text-muted">
            There’s no account for {params.phoneNumber || 'that number'}. Fill in your details below to
            join the network.
          </Text>
        </View>
      ) : null}
      <Controller
        control={control}
        name="phoneNumber"
        render={({ field }) => (
          <TextField
            label="Phone number"
            placeholder="e.g. 0244000000"
            keyboardType="phone-pad"
            autoComplete="tel"
            textContentType="telephoneNumber"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.phoneNumber?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="fullName"
        render={({ field }) => (
          <TextField
            label="Full name"
            placeholder="e.g. Mr. Vincent Kumah"
            autoComplete="name"
            textContentType="name"
            autoCapitalize="words"
            returnKeyType="next"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.fullName?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="zone"
        render={({ field }) => (
          <TextField
            label="Zone"
            placeholder="The zone you belong to"
            autoCapitalize="words"
            returnKeyType="next"
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.zone?.message}
          />
        )}
      />
      <Controller
        control={control}
        name="department"
        render={({ field }) => (
          <TextField
            label="Department"
            placeholder="The department you belong to"
            autoCapitalize="words"
            returnKeyType="next"
            onSubmitEditing={() => pinRef.current?.focus()}
            value={field.value}
            onChangeText={field.onChange}
            onBlur={field.onBlur}
            error={errors.department?.message}
          />
        )}
      />
      <ProofPicker file={proof} error={proofError} disabled={isSubmitting} onPick={() => void pickProof()} />
      <Controller
        control={control}
        name="pin"
        render={({ field }) => (
          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">Create a 4-digit PIN</Text>
            <PinInput
              ref={pinRef}
              label="New PIN"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              onComplete={() => confirmRef.current?.focus()}
              editable={!isSubmitting}
              error={errors.pin?.message}
            />
          </View>
        )}
      />
      <Controller
        control={control}
        name="confirmPin"
        render={({ field }) => (
          <View className="gap-1.5">
            <Text className="text-sm font-medium text-foreground">Confirm PIN</Text>
            <PinInput
              ref={confirmRef}
              label="Confirm PIN"
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              onComplete={() => confirmRef.current?.blur()}
              editable={!isSubmitting}
              error={errors.confirmPin?.message}
            />
          </View>
        )}
      />
      <Text className="text-sm text-muted">
        Your registration will be reviewed before you can sign in. You’ll get an SMS once it’s
        approved.
      </Text>
      <Button title="Register" loading={isSubmitting} onPress={onSubmit} />
      <Button
        title="Already have an account? Sign in"
        variant="ghost"
        disabled={isSubmitting}
        onPress={backToSignIn}
      />
    </AuthShell>
  );
}

/** Attach (or replace) the proof of discipleship classes: a PDF or a photo. */
function ProofPicker({
  file,
  error,
  disabled,
  onPick,
}: {
  file: LocalFile | null;
  error: string | null;
  disabled: boolean;
  onPick: () => void;
}) {
  const [primary, muted] = useCSSVariable(['--color-primary', '--color-muted']) as string[];
  const border = error ? 'border-danger' : file ? 'border-primary' : 'border-border';
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-foreground">Proof of discipleship classes</Text>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={file ? `Proof attached: ${file.name}. Tap to change.` : 'Attach proof of discipleship classes'}
        disabled={disabled}
        onPress={onPick}
        className={`min-h-14 flex-row items-center gap-3 rounded-2xl border-2 border-dashed bg-surface px-4 py-3 active:opacity-70 ${border}`}>
        <Icon
          name={file ? { ios: 'doc.fill', android: 'description' } : { ios: 'paperclip', android: 'attach_file' }}
          size={22}
          color={file ? primary : muted}
        />
        <View className="flex-1">
          <Text className="text-base text-foreground" numberOfLines={1}>
            {file ? file.name : 'Attach a PDF or photo'}
          </Text>
          {file ? <Text className="text-sm text-muted">Tap to change</Text> : null}
        </View>
      </Pressable>
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
    </View>
  );
}

function Submitted({ message }: { message: string }) {
  const primary = useCSSVariable('--color-primary') as string;
  return (
    <AuthShell subtitle="Registration submitted">
      <View className="items-center gap-3">
        <Icon name={{ ios: 'checkmark.circle.fill', android: 'check_circle' }} size={56} color={primary} />
        <Text selectable className="text-center text-base text-foreground">
          {message}
        </Text>
        <Text className="text-center text-sm text-muted">
          After approval, sign in with your phone number and the PIN you just created.
        </Text>
      </View>
      <Button title="Back to Sign In" onPress={backToSignIn} />
    </AuthShell>
  );
}
