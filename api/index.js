import app from '../server/index.js';

export default function handler(request,response){
  const captured=request.query?.path;
  if(captured){
    const apiPath=Array.isArray(captured)?captured.join('/'):String(captured);
    const current=new URL(request.url,'http://localhost');
    current.searchParams.delete('path');
    const query=current.searchParams.toString();
    request.url=`/api/${apiPath}${query?`?${query}`:''}`;
  }
  return app(request,response);
}
