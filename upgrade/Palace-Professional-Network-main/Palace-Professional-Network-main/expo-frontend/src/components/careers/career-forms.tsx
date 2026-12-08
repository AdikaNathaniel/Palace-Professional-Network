import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, Switch, Text, TextInput, View, type TextInputProps } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { toast } from 'sonner-native';
import { useCSSVariable } from 'uniwind';

import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useMySeeker } from '@/hooks/careers';
import { careersApi } from '@/lib/api/endpoints';
import { JOB_TYPES, type JobType, type SeekerProfile } from '@/lib/api/types';
import { queryKeys } from '@/lib/query-client';

/** A taller, multi-line box for descriptions, with a character limit. */
function LongField({
  label,
  error,
  maxLength,
  value,
  ...rest
}: TextInputProps & { label: string; error?: string; maxLength: number; value: string }) {
  const [focused, setFocused] = useState(false);
  const muted = useCSSVariable('--color-muted') as string;
  const border = error ? 'border-danger' : focused ? 'border-primary' : 'border-border';
  return (
    <View className="gap-1.5">
      <Text className="text-sm font-medium text-foreground">{label}</Text>
      <TextInput
        multiline
        value={value}
        maxLength={maxLength}
        placeholderTextColor={muted}
        accessibilityLabel={label}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={`min-h-32 rounded-2xl border-2 bg-surface px-4 py-3 text-base text-foreground ${border}`}
        style={{ textAlignVertical: 'top' }}
        {...rest}
      />
      <View className="flex-row">
        {error ? <Text className="flex-1 text-sm text-danger">{error}</Text> : <View className="flex-1" />}
        <Text className="text-xs text-muted">
          {value.length}/{maxLength}
        </Text>
      </View>
    </View>
  );
}

function FormScroll({ children }: { children: React.ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAwareScrollView
      bottomOffset={96}
      keyboardShouldPersistTaps="handled"
      className="flex-1 bg-background"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerClassName="gap-5 p-4"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}>
      {children}
    </KeyboardAwareScrollView>
  );
}

function ErrorBanner({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View className="rounded-xl border border-danger/30 bg-danger/10 p-3" accessibilityLiveRegion="polite">
      <Text selectable className="text-sm text-danger">
        {message}
      </Text>
    </View>
  );
}

type JobErrors = Partial<Record<'title' | 'organisation' | 'location' | 'jobType' | 'description', string>>;

export function PostJobForm() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [organisation, setOrganisation] = useState('');
  const [location, setLocation] = useState('');
  const [jobType, setJobType] = useState<JobType | null>(null);
  const [description, setDescription] = useState('');
  const [howToApply, setHowToApply] = useState('');
  const [errors, setErrors] = useState<JobErrors>({});
  const [failure, setFailure] = useState<string | null>(null);

  const post = useMutation({
    mutationFn: careersApi.postJob,
    onSuccess: () => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success('Job posted', { description: 'Members can now see it on the Careers tab.' });
      void queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      router.back();
    },
    onError: (error) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFailure(error.message);
    },
  });

  const submit = () => {
    const next: JobErrors = {};
    if (!title.trim()) next.title = 'Enter the job title';
    if (!organisation.trim()) next.organisation = 'Enter the organisation';
    if (!location.trim()) next.location = 'Enter the location';
    if (!jobType) next.jobType = 'Choose the job type';
    if (!description.trim()) next.description = 'Describe the role';
    setErrors(next);
    if (Object.keys(next).length || !jobType) return;
    setFailure(null);
    post.mutate({
      title: title.trim(),
      organisation: organisation.trim(),
      location: location.trim(),
      jobType,
      description: description.trim(),
      howToApply: howToApply.trim() || undefined,
    });
  };

  return (
    <FormScroll>
      <ErrorBanner message={failure} />
      <TextField
        label="Job title"
        placeholder="e.g. Registered Nurse"
        value={title}
        onChangeText={setTitle}
        maxLength={100}
        autoCapitalize="words"
        error={errors.title}
      />
      <TextField
        label="Organisation"
        placeholder="Who is hiring"
        value={organisation}
        onChangeText={setOrganisation}
        maxLength={100}
        autoCapitalize="words"
        error={errors.organisation}
      />
      <TextField
        label="Location"
        placeholder="e.g. Accra, or Remote"
        value={location}
        onChangeText={setLocation}
        maxLength={100}
        autoCapitalize="words"
        error={errors.location}
      />
      <View className="gap-1.5">
        <Text className="text-sm font-medium text-foreground">Job type</Text>
        <View className="flex-row flex-wrap gap-2" accessibilityRole="radiogroup">
          {JOB_TYPES.map((type) => {
            const selected = type === jobType;
            return (
              <Pressable
                key={type}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                onPress={() => {
                  void Haptics.selectionAsync();
                  setJobType(type);
                }}
                className={`h-10 justify-center rounded-full border-2 px-4 ${selected ? 'border-primary bg-primary' : 'border-border bg-surface'}`}>
                <Text className={`text-[15px] font-medium ${selected ? 'text-on-primary' : 'text-foreground'}`}>
                  {type}
                </Text>
              </Pressable>
            );
          })}
        </View>
        {errors.jobType ? <Text className="text-sm text-danger">{errors.jobType}</Text> : null}
      </View>
      <LongField
        label="About the role"
        placeholder="Responsibilities, requirements, salary range if you can share it…"
        value={description}
        onChangeText={setDescription}
        maxLength={3000}
        error={errors.description}
      />
      <LongField
        label="How to apply (optional)"
        placeholder="e.g. Send your CV to careers@example.com by 30 January"
        value={howToApply}
        onChangeText={setHowToApply}
        maxLength={500}
      />
      <Text className="text-sm text-muted">
        Visible to all members for 60 days. Members can message you about it; your phone number isn’t
        shown.
      </Text>
      <Button title="Post Job" loading={post.isPending} onPress={submit} />
    </FormScroll>
  );
}

export function OpenToWorkForm() {
  const mine = useMySeeker();
  if (mine.isPending) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  // Starts from what they saved before (or a fresh, "looking" form).
  return <OpenToWorkFields saved={mine.data} />;
}

function OpenToWorkFields({ saved }: { saved?: SeekerProfile }) {
  const queryClient = useQueryClient();
  const [primary, border] = useCSSVariable(['--color-primary', '--color-border']) as string[];
  const hasSaved = !!saved && (saved.lookingForRole || !!saved.expertise || !!saved.experience);
  const [lookingForRole, setLooking] = useState(hasSaved ? saved.lookingForRole : true);
  const [headline, setHeadline] = useState(saved?.headline ?? '');
  const [expertise, setExpertise] = useState(saved?.expertise ?? '');
  const [experience, setExperience] = useState(saved?.experience ?? '');
  const [errors, setErrors] = useState<{ expertise?: string; experience?: string }>({});
  const [failure, setFailure] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: careersApi.saveSeeker,
    onSuccess: (result) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success(result.lookingForRole ? 'You’re now open to work' : 'You’re no longer listed as open to work');
      queryClient.setQueryData(queryKeys.mySeeker, result);
      void queryClient.invalidateQueries({ queryKey: queryKeys.seekers });
      router.back();
    },
    onError: (error) => {
      void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setFailure(error.message);
    },
  });

  const submit = () => {
    const next: typeof errors = {};
    if (lookingForRole && !expertise.trim()) next.expertise = 'Describe your expertise';
    if (lookingForRole && !experience.trim()) next.experience = 'Describe your work experience';
    setErrors(next);
    if (Object.keys(next).length) return;
    setFailure(null);
    save.mutate({
      lookingForRole,
      headline: headline.trim(),
      expertise: expertise.trim(),
      experience: experience.trim(),
    });
  };

  return (
    <FormScroll>
      <ErrorBanner message={failure} />
      <View className="flex-row items-center gap-3 rounded-2xl bg-surface p-4" style={{ borderCurve: 'continuous' }}>
        <View className="flex-1 gap-0.5">
          <Text className="text-base font-semibold text-foreground">I’m looking for a role</Text>
          <Text className="text-sm text-muted">
            {lookingForRole ? 'Members will see you on Open to Work.' : 'You won’t appear on Open to Work.'}
          </Text>
        </View>
        <Switch
          value={lookingForRole}
          onValueChange={(v) => {
            void Haptics.selectionAsync();
            setLooking(v);
          }}
          trackColor={{ true: primary, false: border }}
          accessibilityLabel="I'm looking for a role"
        />
      </View>
      {lookingForRole ? (
        <>
          <TextField
            label="Headline (optional)"
            placeholder="e.g. Accountant seeking a finance role"
            value={headline}
            onChangeText={setHeadline}
            maxLength={100}
          />
          <LongField
            label="Your expertise"
            placeholder="Your skills, qualifications and the kind of role you want"
            value={expertise}
            onChangeText={setExpertise}
            maxLength={1000}
            error={errors.expertise}
          />
          <LongField
            label="Your work experience"
            placeholder="Previous roles, organisations, years of experience and achievements"
            value={experience}
            onChangeText={setExperience}
            maxLength={3000}
            error={errors.experience}
          />
          <Text className="text-sm text-muted">
            Visible to all members. They can message you; your phone number isn’t shown.
          </Text>
        </>
      ) : null}
      <Button title="Save" loading={save.isPending} onPress={submit} />
    </FormScroll>
  );
}
