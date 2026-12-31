import { Server } from '@/api/server/getServer';
import {
    BOT_BANNER_URL,
    MC_BANNER_URL,
    getServerBadgeLabel,
    getServerBannerUrl,
    isDiscordBotServer,
    isMinecraftServer,
} from '@/lib/serverArtwork';

function makeServer(overrides: Partial<Server>): Server {
    return {
        id: 'srv001',
        identifier: 'serv_00000000-0000-4000-8000-000000000001' as Server['identifier'],
        internalId: 1,
        __deprecatedUuidShort: 'srv001',
        uuid: '00000000-0000-4000-8000-000000000001',
        name: 'Test Server',
        node: 'Node1',
        isNodeUnderMaintenance: false,
        sftpDetails: { ip: '127.0.0.1', port: 2022 },
        invocation: '',
        dockerImage: '',
        description: '',
        limits: { memory: 512, swap: 0, disk: 2048, io: 500, cpu: 100, threads: '' },
        eggFeatures: [],
        featureLimits: { databases: 0, allocations: 1, backups: 1 },
        isTransferring: false,
        skipScripts: false,
        variables: [],
        allocations: [],
        status: null,
        ...overrides,
    };
}

describe('serverArtwork Discord Bot & Minecraft detection', () => {
    it('identifies Python and Node.js Discord bot eggs and applies bot artwork', () => {
        const pyBot = makeServer({
            name: 'Moderation Bot',
            invocation: 'python3 main.py',
            dockerImage: 'ghcr.io/pterodactyl/yolks:python_3.12',
        });
        const nodeBot = makeServer({
            name: 'Music Helper',
            invocation: 'node index.js',
            dockerImage: 'ghcr.io/pterodactyl/yolks:nodejs_20',
        });
        const unnamedGenericNodeEgg = makeServer({
            name: 'Worker #1',
            description: '',
            invocation: 'if [[ -d .git ]]; then git pull; fi; npm install --production; node /home/container/index.js',
            dockerImage: 'ghcr.io/parkervcp/yolks:nodejs_18',
        });

        expect(isMinecraftServer(pyBot)).toBe(false);
        expect(isDiscordBotServer(pyBot)).toBe(true);
        expect(getServerBadgeLabel(pyBot)).toBe('PYTHON BOT');
        expect(getServerBannerUrl(pyBot)).toBe(BOT_BANNER_URL);

        expect(isMinecraftServer(nodeBot)).toBe(false);
        expect(isDiscordBotServer(nodeBot)).toBe(true);
        expect(getServerBadgeLabel(nodeBot)).toBe('NODE.JS BOT');
        expect(getServerBannerUrl(nodeBot)).toBe(BOT_BANNER_URL);

        expect(isMinecraftServer(unnamedGenericNodeEgg)).toBe(false);
        expect(isDiscordBotServer(unnamedGenericNodeEgg)).toBe(true);
        expect(getServerBadgeLabel(unnamedGenericNodeEgg)).toBe('NODE.JS BOT');
        expect(getServerBannerUrl(unnamedGenericNodeEgg)).toBe(BOT_BANNER_URL);
    });

    it('keeps Minecraft Paper server classified as Minecraft even if named with Discord', () => {
        const mc = makeServer({
            name: 'Discord SMP',
            invocation: 'java -jar paper.jar',
            dockerImage: 'ghcr.io/pterodactyl/yolks:java_21',
        });

        expect(isMinecraftServer(mc)).toBe(true);
        expect(isDiscordBotServer(mc)).toBe(false);
        expect(getServerBadgeLabel(mc)).toBe('PAPER');
        expect(getServerBannerUrl(mc)).toBe(MC_BANNER_URL);
    });
});
