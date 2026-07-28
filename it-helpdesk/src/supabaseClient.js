import { createClient } from '@supabase/supabase-js';

// Supabase Project URL
const supabaseUrl = 'https://sczflwubzbdrqfrsahju.supabase.co';

const supabaseAnonKey = 'sb_publishable_G0e8aEjVtzzk3h8VpvI2yA_nqEK9Dk8';

export const supabase = createClient(supabaseUrl, supabaseAnonKey);