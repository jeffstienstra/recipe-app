// controllers/importController.js
// POST /api/recipes/from-url  { url }  ->  { method, recipe }
// Returns recipe data shaped like your Recipe model. It does NOT save anything;
// your form pre-fills from it and you submit as usual.
//
// No AI and no API keys: reads the schema.org Recipe JSON-LD that recipe sites embed.
// Optional: npm i express-rate-limit

const dns = require('dns').promises;
const net = require('net');

const CATEGORIES = ['Appetizer', 'Breakfast', 'Dessert', 'Drink', 'Entree', 'Salad', 'Side'];

/* ---------- safe fetching (this endpoint fetches arbitrary URLs) ---------- */

function isPrivateIp(ip) {
    if (net.isIPv4(ip)) {
        const [a, b] = ip.split('.').map(Number);
        return a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
    }
    const l = ip.toLowerCase();
    return l === '::1' || l === '::' || l.startsWith('fc') || l.startsWith('fd') ||
        l.startsWith('fe80') || l.startsWith('::ffff:');
    }

    async function assertPublicUrl(raw) {
    const u = new URL(raw);
    if (!['http:', 'https:'].includes(u.protocol)) throw new Error('Only http(s) URLs are allowed');
    const addrs = await dns.lookup(u.hostname, { all: true });
    if (addrs.some((a) => isPrivateIp(a.address))) throw new Error('That URL is not allowed');
    return u;
    }

    async function fetchHtml(raw) {
    let url = raw;
    for (let i = 0; i < 4; i++) {
        const u = await assertPublicUrl(url);
        const res = await fetch(u, {
        redirect: 'manual', // re-check every redirect target
        headers: { 'User-Agent': 'Mozilla/5.0 (compatible; RecipeImporter/1.0)', Accept: 'text/html' },
        signal: AbortSignal.timeout(10000),
        });
        const loc = res.headers.get('location');
        if (res.status >= 300 && res.status < 400 && loc) { url = new URL(loc, u).toString(); continue; }
        if (!res.ok) throw new Error(`The site returned ${res.status}`);
        return (await res.text()).slice(0, 2_000_000);
    }
    throw new Error('Too many redirects');
    }

    /* ---------- schema.org JSON-LD parsing ---------- */

    const clean = (s) =>
    String(s ?? '')
        .replace(/<[^>]+>/g, '')
        .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&#39;|&apos;/g, "'")
        .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
        .replace(/\s+/g, ' ').trim();

    function pickRecipe(node) {
    if (!node || typeof node !== 'object') return null;
    if (Array.isArray(node)) {
        for (const n of node) { const r = pickRecipe(n); if (r) return r; }
        return null;
    }
    const t = node['@type'];
    if (t === 'Recipe' || (Array.isArray(t) && t.includes('Recipe'))) return node;
    return pickRecipe(node['@graph']);
    }

    function findRecipeLd(html) {
    const re = /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
    let m;
    while ((m = re.exec(html))) {
        try { const r = pickRecipe(JSON.parse(m[1])); if (r) return r; } catch { /* skip bad block */ }
    }
    return null;
    }

    const minutes = (iso) => {
    const m = /PT(?:(\d+)H)?(?:(\d+)M)?/.exec(iso || '');
    const total = m ? (Number(m[1]) || 0) * 60 + (Number(m[2]) || 0) : 0;
    return total || undefined;
    };

    const steps = (ins) => {
    if (!ins) return [];
    if (typeof ins === 'string') return [ins];
    if (Array.isArray(ins)) return ins.flatMap(steps);
    if (ins.itemListElement) return steps(ins.itemListElement);
    return ins.text ? [ins.text] : [];
    };

    const firstImage = (img) =>
    !img ? undefined : typeof img === 'string' ? img : Array.isArray(img) ? firstImage(img[0]) : img.url;

    function pickCategory(c) {
    const s = [].concat(c || []).join(' ').toLowerCase();
    const map = [['appetizer', 'Appetizer'], ['starter', 'Appetizer'], ['breakfast', 'Breakfast'],
        ['brunch', 'Breakfast'], ['dessert', 'Dessert'], ['drink', 'Drink'], ['beverage', 'Drink'],
        ['cocktail', 'Drink'], ['salad', 'Salad'], ['side', 'Side']];
    for (const [k, v] of map) if (s.includes(k)) return v;
    return 'Entree';
    }

    function fromJsonLd(html) {
    const r = findRecipeLd(html);
    if (!r) return null;
    return shape({
        title: clean(r.name),
        description: clean(r.description),
        prepTime: minutes(r.prepTime),
        cookTime: minutes(r.cookTime),
        category: pickCategory(r.recipeCategory),
        ingredients: [].concat(r.recipeIngredient || []).map(clean),
        instructions: steps(r.recipeInstructions).map(clean).filter(Boolean).join('\n'),
        image: firstImage(r.image),
    });
    }

    /* ---------- shared: whitelist to your schema ---------- */

    function shape(a) {
    const str = (v) => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
    const num = (v) => (Number.isFinite(Number(v)) && v !== null && v !== '' && Number(v) > 0 ? Math.round(Number(v)) : undefined);
    const ingredients = [].concat(a.ingredients || []).map(str).filter(Boolean);
    const instructions = Array.isArray(a.instructions) ? a.instructions.map(str).filter(Boolean).join('\n') : str(a.instructions);
    if (!str(a.title) || !ingredients.length || !instructions) return null;

    const out = { title: str(a.title), ingredients, instructions };
    if (str(a.description)) out.description = str(a.description);
    if (str(a.image)) out.image = str(a.image);
    if (str(a.notes)) out.notes = str(a.notes);
    if (num(a.prepTime)) out.prepTime = num(a.prepTime);
    if (num(a.cookTime)) out.cookTime = num(a.cookTime);
    out.category = CATEGORIES.includes(a.category) ? a.category : 'Entree';
    return out;
    }

    /* ---------- the route handler ---------- */

    exports.importFromUrl = async (req, res) => {
    try {
        const { url } = req.body || {};
        if (typeof url !== 'string' || !url) return res.status(400).json({ message: 'url is required' });

        const html = await fetchHtml(url);
        const recipe = fromJsonLd(html);
        if (!recipe) {
        return res.status(422).json({ message: 'No structured recipe data found on that page' });
        }

        recipe.notes = `Source: ${url}`;
        res.json({ recipe });
    } catch (err) {
        console.error('importFromUrl error:', err.message);
        res.status(422).json({ message: `Import failed: ${err.message}` });
    }
};