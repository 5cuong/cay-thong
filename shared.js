/* Kết nối kho ảnh chung (Supabase). Mọi yêu cầu đều phải kèm mã của cây. */
window.CHUNG = (() => {
  const cfg = window.CAY_CHUNG || {}, url = (cfg.url || '').trim().replace(/\/+$/, '').replace(/\/rest\/v1$/, ''), key = (cfg.key || '').trim();
  const mem = {}, get = k => { try { return localStorage.getItem(k) ?? mem[k] ?? ''; } catch (e) { return mem[k] || ''; } }, put = (k, v) => { mem[k] = v; try { localStorage.setItem(k, v); } catch (e) { } };
  const on = !!(url && key); let code = '', admin = '', mine = {};
  if (on) {
    const h = new URLSearchParams(location.hash.slice(1));
    if (h.get('ma')) put('cay-ma', h.get('ma')); if (h.get('chu')) put('cay-chu', h.get('chu'));
    code = get('cay-ma'); admin = get('cay-chu'); try { mine = JSON.parse(get('cay-anh-toi') || '{}'); } catch (e) { }
    // giấu mã chủ cây khỏi thanh địa chỉ để không gửi nhầm cho người khác
    if (h.get('chu')) history.replaceState(null, '', location.pathname + location.search + '#ma=' + encodeURIComponent(code));
  }
  async function rpc(fn, body) {
    let r; try { r = await fetch(`${url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: key, 'Content-Type': 'application/json' }, body: JSON.stringify(body) }); } catch (e) { throw new Error('MANG'); }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(j && /^[A-Z_]{3,20}$/.test(j.message || '') ? j.message : 'KHO');
    return j;
  }
  const toBlobUrl = d => {
    if (typeof d !== 'string' || !d.startsWith('data:image/jpeg;base64,')) throw new Error('ANH_HONG');
    const b = atob(d.slice(23)), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return URL.createObjectURL(new Blob([u], { type: 'image/jpeg' }));
  };
  return {
    on, get code() { return code; }, set code(v) { code = v.trim(); put('cay-ma', code); },
    get name() { return get('cay-ten'); }, set name(v) { put('cay-ten', v); },
    link: () => location.href.split('#')[0] + '#ma=' + encodeURIComponent(code),
    list: () => rpc('cay_xem', { p_ma: code }),
    image: async id => toBlobUrl(await rpc('cay_anh', { p_ma: code, p_id: id })),
    async add(data, ten, loi, mon = -1) { const r = await rpc('cay_them', { p_ma: code, p_ten: ten, p_loi: loi, p_du_lieu: data, p_mon: mon }), x = Array.isArray(r) ? r[0] : r; mine[x.id] = x.khoa; put('cay-anh-toi', JSON.stringify(mine)); return x.id; },
    canRemove: id => !!(admin || mine[id]),
    remove: id => rpc('cay_go', { p_ma: code, p_id: id, p_khoa: mine[id] || admin }),
    say: e => ({ SAI_MA: 'Mã cây chưa đúng.', CAY_DAY: 'Cây đã đầy ảnh, không treo thêm được.', ANH_LON: 'Ảnh quá lớn.', MANG: 'Không có mạng hoặc chưa kết nối được kho ảnh.', KHONG_DUOC: 'Bạn không gỡ được ảnh này.' }[e && e.message] || 'Kho ảnh đang gặp lỗi, thử lại sau nhé.')
  };
})();
