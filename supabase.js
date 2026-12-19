import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

// Replace these two values with your own Supabase project details.
const SUPABASE_URL = "https://pjlnmwurtmacwjymzusy.supabase.co/rest/v1/";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_0dvfCSfp76-UH_t9MGZf-g_lgduZDgL";

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
