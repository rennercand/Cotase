import http from 'k6/http';
import {check,sleep} from 'k6';
export const options={stages:[{duration:'10s',target:1},{duration:'20s',target:10},{duration:'30s',target:10},{duration:'10s',target:0}],thresholds:{http_req_failed:[{threshold:'rate<0.01',abortOnFail:true,delayAbortEval:'15s'}],http_req_duration:['p(95)<500'],checks:['rate>0.99']}};
// Deliberately fixed local target; never direct this script at third-party sites.
const base='http://127.0.0.1:8000';
export default function(){const responses=http.batch([['GET',base+'/'],['GET',base+'/comparar.html'],['GET',base+'/data/quotes.json'],['GET',base+'/data/offers-demo.json']]);for(const r of responses)check(r,{'HTTP 200':x=>x.status===200});sleep(1);}
