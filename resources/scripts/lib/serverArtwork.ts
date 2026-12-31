import { Server } from '@/api/server/getServer';
import { getHyperPrefs } from '@/lib/thundercloud';

export const MC_BANNER_URL = '/themes/thundercloud/images/mc-banner.jpg';
export const MC_ICON_URL = '/themes/thundercloud/images/mc-icon.jpg';
export const BOT_BANNER_URL = '/themes/thundercloud/images/bot-banner.jpg';

const MC_PATTERNS = [
    /minecraft/i,
    /\bmc\b/i,
    /\bsmp\b/i,
    /paper/i,
    /spigot/i,
    /purpur/i,
    /bungee/i,
    /velocity/i,
    /waterfall/i,
    /forge/i,
    /fabric/i,
    /neoforge/i,
    /bukkit/i,
    /folia/i,
    /pufferfish/i,
    /quilt/i,
    /bedrock/i,
    /pocketmine/i,
    /nukkit/i,
    /vanilla/i,
    /survival/i,
    /skyblock/i,
    /lobby/i,
    /proxy/i,
    /eula/i,
    /\.jar\b/i,
    /yolks:java/i,
];

const BOT_PATTERNS = [
    /discord/i,
    /\bbot\b/i,
    /\bpython\b/i,
    /python\d+(?:\.\d+)?/i,
    /node\.?js/i,
    /nodejs_\d+/i,
    /yolks:python/i,
    /yolks:nodejs/i,
    /yolks:bot/i,
    /discord\.js/i,
    /discord\.py/i,
    /pycord/i,
    /disnake/i,
    /nextcord/i,
    /requirements\.txt/i,
    /package\.json/i,
    /pip3?\s+install/i,
    /npm\s+(?:ci|install|start|run)/i,
    /yarn\s+(?:install|start)/i,
    /\b(?:python3?|node)\s+/i,
    /\bMAIN_FILE\b/,
    /\bGIT_ADDRESS\b/,
    /\bJS_FILE\b/,
    /\bPY_FILE\b/,
    /\bBOT_JS_FILE\b/,
    /\bBOT_PY_FILE\b/,
];

function buildServerHaystack(server: Server): string {
    return [
        server.name || '',
        server.description || '',
        server.invocation || '',
        server.dockerImage || '',
        (server.eggFeatures || []).join(' '),
        (server.variables || []).map((v) => `${v.name} ${v.envVariable} ${v.serverValue}`).join(' '),
    ].join(' ');
}

export function isMinecraftServer(server: Server): boolean {
    const haystack = buildServerHaystack(server);
    return MC_PATTERNS.some((re) => re.test(haystack));
}

export function isDiscordBotServer(server: Server): boolean {
    if (isMinecraftServer(server)) return false;
    const haystack = buildServerHaystack(server);
    return BOT_PATTERNS.some((re) => re.test(haystack));
}

export function getServerBadgeLabel(server: Server): string {
    const text = `${server.name || ''} ${server.description || ''} ${server.invocation || ''} ${server.dockerImage || ''}`.toLowerCase();
    if (text.includes('bungee')) return 'BUNGEECORD';
    if (text.includes('velocity')) return 'VELOCITY';
    if (text.includes('waterfall')) return 'WATERFALL';
    if (text.includes('purpur')) return 'PURPUR';
    if (text.includes('paper')) return 'PAPER';
    if (text.includes('pufferfish')) return 'PUFFERFISH';
    if (text.includes('folia')) return 'FOLIA';
    if (text.includes('spigot')) return 'SPIGOT';
    if (text.includes('neoforge')) return 'NEOFORGE';
    if (text.includes('forge')) return 'FORGE';
    if (text.includes('fabric')) return 'FABRIC';
    if (text.includes('quilt')) return 'QUILT';
    if (text.includes('bedrock') || text.includes('pocketmine') || text.includes('nukkit')) return 'BEDROCK';
    if (isMinecraftServer(server)) return 'MINECRAFT';
    if (/discord\.?js/i.test(text)) return 'DISCORD.JS';
    if (/discord\.?py|pycord|disnake|nextcord/i.test(text)) return 'DISCORD.PY';
    if (text.includes('discord')) return 'DISCORD BOT';
    if (text.includes('python') || /yolks:python|py_file|bot_py_file|pip3?\s+install/i.test(text)) return 'PYTHON BOT';
    if (/node\.?js|yolks:nodejs|js_file|bot_js_file|package\.json|npm\s+(?:ci|install|start|run)/i.test(text)) return 'NODE.JS BOT';
    if (isDiscordBotServer(server)) return 'DISCORD BOT';
    return (server.node || 'SERVER').toUpperCase();
}

export function getServerBannerUrl(server: Server): string | null {
    const prefs = getHyperPrefs();
    const custom = prefs.serverBanners?.[server.uuid] || prefs.serverBanners?.[server.id];
    if (custom && custom.trim()) return custom.trim();
    if (isMinecraftServer(server)) return MC_BANNER_URL;
    if (isDiscordBotServer(server)) return BOT_BANNER_URL;
    return null;
}

export function getServerIconUrl(server: Server): string | null {
    const prefs = getHyperPrefs();
    const custom = prefs.serverBanners?.[server.uuid] || prefs.serverBanners?.[server.id];
    if (custom && custom.trim()) return custom.trim();
    if (isMinecraftServer(server)) return MC_ICON_URL;
    if (isDiscordBotServer(server)) return BOT_BANNER_URL;
    return null;
}
