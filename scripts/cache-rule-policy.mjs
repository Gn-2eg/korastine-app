// Narrow interpreter for the supported Cloudflare expression subset. Fail on unknown syntax.
export function evaluate(expression,{host="korastine.de5.net",path="/",query="",responseCode=200,mediaType="image/png"}={}){
 const toks=expression.match(/"(?:[^"\\]|\\.)*"|[A-Za-z_.]+|\d+|[(),]/g)||[];
 if(toks.join("").replaceAll(" ","")!==expression.replace(/\s+/g,""))throw Error("Unsupported expression token");
 let i=0;const take=x=>{if(toks[i]!==x)throw Error("Expected "+x+" at "+i);i++};
 const field=x=>{const v={"http.host":host,"http.request.uri.path":path,"http.request.uri.query":query,"http.response.code":responseCode,"http.response.content_type.media_type":mediaType}[x];if(v===undefined)throw Error("Unknown field "+x);return v};
 const str=()=>JSON.parse(toks[i++]);
 function atom(){const t=toks[i++];if(t==="("){const v=or();take(")");return v}if(t==="true")return true;if(t==="starts_with"||t==="ends_with"){take("(");const v=field(toks[i++]);take(",");const s=str();take(")");return t==="starts_with"?v.startsWith(s):v.endsWith(s)}const v=field(t);take("eq");return v===str()}
 function not(){if(toks[i]==="not"){i++;return !not()}return atom()}
 function and(){let v=not();while(toks[i]==="and"){i++;const r=not();v=v&&r}return v}
 function or(){let v=and();while(toks[i]==="or"){i++;const r=and();v=v||r}return v}
 const v=or();if(i!==toks.length)throw Error("Trailing token "+toks[i]);return v;
}
export function matchingRules(spec,url){return spec.rules.filter(r=>evaluate(r.expression,{path:url.pathname,query:url.search.slice(1),host:url.hostname==="127.0.0.1"?"korastine.de5.net":url.hostname}))}
