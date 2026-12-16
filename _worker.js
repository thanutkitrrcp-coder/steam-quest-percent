// Cloudflare Worker: ส่วนใหญ่เสิร์ฟไฟล์นิ่งตามเดิม มีแค่ /api/geo ที่ตอบประเทศ/จังหวัดโดยประมาณ
// (ใช้นับสถิติผู้ใช้ทั่วไปเพื่อรายงานการเผยแพร่ ไม่ส่ง IP กลับและไม่เก็บไว้ที่ใด)
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/geo') {
      const cf = request.cf || {};
      const body = JSON.stringify({ ok: true, country: cf.country || '', region: cf.region || '', city: cf.city || '' });
      return new Response(body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
    }
    return env.ASSETS.fetch(request);
  }
};
