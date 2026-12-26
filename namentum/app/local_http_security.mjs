const LOCAL_HOSTS=new Set(['127.0.0.1','localhost','[::1]','::1']);
function splitHost(value=''){
  const s=String(value||'').trim().toLowerCase();
  if(!s)return {hostname:'',port:''};
  if(s.startsWith('[')){
    const i=s.indexOf(']');
    if(i<0)return {hostname:s,port:''};
    return {hostname:s.slice(0,i+1),port:s.slice(i+1).replace(/^:/,'')};
  }
  const i=s.lastIndexOf(':');
  if(i>0&&/^\d+$/.test(s.slice(i+1)))return {hostname:s.slice(0,i),port:s.slice(i+1)};
  return {hostname:s,port:''};
}
export function localHostHeaderAllowedV1(hostHeader,activePort){
  const {hostname,port}=splitHost(hostHeader);
  if(!LOCAL_HOSTS.has(hostname))return false;
  return !port||String(port)===String(activePort);
}
export function localOriginAllowedV1(origin,activePort){
  if(origin==null||String(origin).trim()==='')return true;
  try{
    const u=new URL(String(origin));
    if(u.protocol!=='http:')return false;
    const host=u.hostname.toLowerCase();
    if(!['127.0.0.1','localhost','::1'].includes(host))return false;
    const effective=u.port||'80';
    return String(effective)===String(activePort);
  }catch{return false;}
}
export function localRequestAllowedV1(req,activePort){
  if(!localHostHeaderAllowedV1(req?.headers?.host,activePort))return {ok:false,reason:'host_not_local'};
  const method=String(req?.method||'GET').toUpperCase();
  if(!['GET','HEAD','OPTIONS'].includes(method)&&!localOriginAllowedV1(req?.headers?.origin,activePort))return {ok:false,reason:'origin_not_local'};
  return {ok:true,reason:'local'};
}
