import { makers } from '../lib/makers';
const columns = ['id','name_en','name_ar','city_en','city_ar','zone_en','zone_ar','activity','types_en','types_ar','hs6','claim_en','claim_ar','source','checked','recheck'];
function field(value: string) { return '"' + value.replaceAll('"','""') + '"'; }
export function GET() {
  const rows = makers.map(m => [m.id,m.name.en,m.name.ar,m.city.en,m.city.ar,m.zone?.en ?? '',m.zone?.ar ?? '',m.activity,
    m.productTypes.map(t => t.en).join('|'),m.productTypes.map(t => t.ar).join('|'),m.groups.join('|'),
    m.claim.en,m.claim.ar,m.source,m.checked,m.recheck]);
  return new Response([columns,...rows].map(r => r.map(field).join(',')).join('\r\n')+'\r\n',
    {headers:{'Content-Type':'text/csv; charset=utf-8'}});
}
