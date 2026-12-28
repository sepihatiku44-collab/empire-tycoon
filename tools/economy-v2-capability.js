'use strict';
/**
 * D2c: fail-closed protocol negotiator. Not imported into live client.
 * No URL flag, localStorage entry or arbitrary client object may enable live pricing.
 * Callers must supply the result of an authenticated Supabase Edge response.
 */
const {VERSION}=require('./economy-v2-model');
const PROTOCOL='empire-economy-capability-v1';
const EXPECTED_GUARD='economy-v2-guard-v1';
const DISABLED=Object.freeze({enabled:false,reason:'unsupported_or_unverified_server'});

function verifyCapability(response,{authenticated=false,serverValidated=false}={}){
 if(!authenticated||!serverValidated||!response||typeof response!=='object'||Array.isArray(response))
   return DISABLED;
 const validKeys=Object.keys(response).every(k=>['protocol','enabled','model','guard','expiresAt','issuedAt'].includes(k));
 if(!validKeys)return DISABLED;
 if(response.protocol!==PROTOCOL||response.enabled!==true||
    response.model!==VERSION||response.guard!==EXPECTED_GUARD)
   return DISABLED;
 if(!Number.isSafeInteger(response.issuedAt)||!Number.isSafeInteger(response.expiresAt))
   return DISABLED;
 if(response.expiresAt<=response.issuedAt||response.expiresAt-response.issuedAt>300000)
   return DISABLED;
 // Caller is expected to use the server-synchronised clock, not Date.now() supplied by the phone.
 return Object.freeze({enabled:true,model:VERSION,guard:EXPECTED_GUARD,issuedAt:response.issuedAt,expiresAt:response.expiresAt});
}
function isCurrentCapability(capability,serverTime){
 return capability?.enabled===true && Number.isSafeInteger(serverTime) &&
   serverTime>=capability.issuedAt && serverTime<capability.expiresAt;
}
module.exports={PROTOCOL,EXPECTED_GUARD,DISABLED,verifyCapability,isCurrentCapability};
