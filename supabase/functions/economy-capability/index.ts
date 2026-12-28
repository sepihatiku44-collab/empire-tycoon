// D2c staged endpoint. Deploy only after the save validation rules support economy v2.
// No client code currently invokes this endpoint.
import { createClient } from "npm:@supabase/supabase-js@2";

const MODEL_VERSION = "economy-v2-candidate-1";
const PROTOCOL = "empire-economy-capability-v1";
const REQUIRED_GUARD = "economy-v2-guard-v1";
// Deliberate hard stop: change in the same reviewed release that upgrades the
// production save Edge guard; no environment flag alone can turn pricing on.
const DEPLOYED_SAVE_GUARD = "economy-v1";
const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
};
function reply(data: unknown,status=200) {
  return new Response(JSON.stringify(data),{status,headers});
}
Deno.serve(async req => {
  if(req.method==="OPTIONS")return new Response("ok",{headers});
  if(req.method!=="GET")return reply({error:"Method not allowed"},405);
  const token=(req.headers.get("Authorization")||"").replace(/^Bearer /,"");
  if(!token)return reply({enabled:false,reason:"sign_in_required"},401);
  try {
    const auth=createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_ANON_KEY")!,
      {global:{headers:{Authorization:"Bearer "+token}},auth:{persistSession:false}}
    );
    const {data,error}=await auth.auth.getUser(token);
    if(error||!data.user)return reply({enabled:false,reason:"sign_in_required"},401);
    const guardMatches=DEPLOYED_SAVE_GUARD===REQUIRED_GUARD;
    const enabled=guardMatches&&Deno.env.get("ECONOMY_V2_ENABLED")==="true";
    const issuedAt=Date.now();
    return reply({
      protocol:PROTOCOL,
      enabled,
      model:MODEL_VERSION,
      guard:DEPLOYED_SAVE_GUARD,
      issuedAt,
      expiresAt:issuedAt+300000,
    });
  } catch {
    // Fail closed; never disclose edge secrets or assume capability on network error.
    return reply({enabled:false,reason:"capability_unavailable"},503);
  }
});
