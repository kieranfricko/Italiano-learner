import { withSupabase } from "@supabase/server"
const headers = {
 "Access-Control-Allow-Origin":"https://fullcourtdirector.com",
 "Access-Control-Allow-Headers":"authorization, apikey, x-client-info, content-type",
 "Cache-Control":"no-store"
}
const check = withSupabase({auth:"user"}, async (_req,ctx)=>{
 const {data,error}=await ctx.supabase.from("italiano_events").select("seq").order("seq",{ascending:false}).limit(1)
 return Response.json({ok:!error,latest:data?.[0]?.seq??0},{status:error?503:200,headers})
})
export default {fetch:(req:Request)=>req.method==="OPTIONS"?new Response(null,{headers}):check(req)}
