import {handle} from "./handler.mjs";
Deno.serve(req=>handle(req,{base:Deno.env.get("SUPABASE_URL"),key:Deno.env.get("SUPABASE_ANON_KEY")}));
