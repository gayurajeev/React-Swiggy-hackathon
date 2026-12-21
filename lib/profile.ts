import { supabase } from './supabase';

export async function saveAdultProfile(userId: string, displayName: string) {
  const values = { display_name: displayName.trim(), age_attested: true };
  const { data, error: readError } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();
  if (readError) return readError;
  if (data) {
    const { error } = await supabase.from('profiles').update(values).eq('id', userId);
    return error;
  }
  const { error } = await supabase.from('profiles').insert({ id: userId, ...values });
  return error;
}
