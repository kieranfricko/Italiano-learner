import {createClient} from '@supabase/supabase-js'
import {url,publishableKey} from './public-config'
export const client=createClient(url,publishableKey,{auth:{detectSessionInUrl:false}})
export async function exchange(ops,cursor,owner){
 if(ops.length){
   const {error}=await client.rpc('italiano_append',{batch:ops})
   if(error)throw error
 }
 const {data,error}=await client.from('italiano_events').select('seq,payload').eq('owner_id',owner).gt('seq',cursor).order('seq').limit(200)
 if(error)throw error
 return data
}
export function watch(owner,refresh){
 const chan=client.channel('italiano-'+owner).on('postgres_changes',{
  event:'INSERT',schema:'public',table:'italiano_events',filter:'owner_id=eq.'+owner
 },refresh).subscribe()
 return ()=>client.removeChannel(chan)
}
