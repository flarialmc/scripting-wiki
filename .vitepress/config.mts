import { defineConfig, type DefaultTheme } from "vitepress";

const legacy: DefaultTheme.SidebarItem[] = [
    {
        text: "Getting Started",
        items: [
            {
                text: "Prerequisites",
                link: "/getting-started/prerequisites.md"
            },
            {
                text: "First Script",
                link: "/getting-started/first_script.md"
            },
        ]
    },
    { text: "API", items: [
            { text: "script", link: "/api/script.md" },
            { text: "Client", collapsed: false, items: [
                { text: "audio", link: "/api/client/audio.md" },
                { text: "client", link: "/api/client/client.md" },
                { text: "network", link: "/api/client/network.md" }
            ]},
            { text: "Game", collapsed: false, items: [
                { text: "entity", link: "/api/game/entity.md" },
                { text: "events", link: "/api/game/events.md" },
                { text: "player", link: "/api/game/player.md" },
                { text: "server", link: "/api/game/server.md" },
                { text: "world", link: "/api/game/world.md" }
            ]},
            { text: "GUI", collapsed: false, items: [
                { text: "constraints", link: "/api/gui/constraints.md" },
                { text: "gui", link: "/api/gui/gui.md" },
                { text: "settings", link: "/api/gui/settings.md" }
            ]},
            { text: "ImGui", collapsed: false, items: [
                { text: "drawlist", link: "/api/imgui/drawlist.md" },
                { text: "imgui", link: "/api/imgui/imgui.md" }
            ]},
            { text: "Misc", collapsed: false, items: [
                { text: "fs", link: "/api/misc/fs.md" },
                { text: "globals", link: "/api/misc/globals.md" },
                { text: "objects", link: "/api/misc/objects.md" },
                { text: "utils", link: "/api/misc/util.md" }
            ]}
        ]}
];

export default defineConfig({
    title: "Flarial Scripting",
    description: "Build Flarial V3 plugins with AngelScript. Guides, API reference and examples.",
    cleanUrls: true,
    lastUpdated: true,
    srcExclude: ["README.md"],
    head: [["link", { rel: "icon", href: "https://flarial.xyz/logo.svg" }]],
    markdown: { languageAlias: { angelscript: "cpp" } },
    themeConfig: {
        logo: "https://flarial.xyz/logo.svg",
        search: { provider: "local" },
        socialLinks: [{ icon: "github", link: "https://github.com/flarialmc/scripting-wiki" }],
        nav: [
            { text: "V3 overview", link: "/" },
            { text: "Getting started", link: "/v3/getting-started" },
            { text: "V2 (Lua)", link: "/legacy" }
        ],
        sidebar: {
            "/legacy": legacy,
            "/api/": legacy,
            "/examples/": legacy,
            "/getting-started/": legacy,
            "/": [
                {
                    text: "Guides",
                    items: [
                        { text: "Getting started", link: "/v3/getting-started" },
                        { text: "Modules", link: "/v3/modules" },
                        { text: "Settings", link: "/v3/settings" },
                        { text: "Setting types", link: "/v3/setting-types" },
                        { text: "Events", link: "/v3/events" },
                        { text: "Language", link: "/v3/language" },
                        { text: "Maps and sets", link: "/v3/containers" },
                    ]
                },
                {
                    text: "Player and input",
                    items: [
                        { text: "Keyboard and mouse", link: "/v3/keyboard-mouse" },
                        { text: "Game controls", link: "/v3/game-controls" },
                        { text: "Camera", link: "/v3/camera" },
                        { text: "Combat", link: "/v3/combat" },
                        { text: "Inventory", link: "/v3/inventory" },
                        { text: "Chat", link: "/v3/chat" },
                        { text: "Commands", link: "/v3/commands" },
                    ]
                },
                {
                    text: "World",
                    items: [
                        { text: "World", link: "/v3/world" },
                        { text: "Actors", link: "/v3/actors" },
                        { text: "Players", link: "/v3/players" },
                        { text: "Network and module state", link: "/v3/network" },
                        { text: "Hive", link: "/v3/hive" },
                    ]
                },
                {
                    text: "Drawing and UI",
                    items: [
                        { text: "Render event", link: "/v3/render-event" },
                        { text: "Immediate UI", link: "/v3/immediate-ui" },
                        { text: "Drawing", link: "/v3/drawing" },
                        { text: "World geometry", link: "/v3/world-geometry" },
                        { text: "HUD", link: "/v3/hud" },
                        { text: "Item rendering", link: "/v3/item-rendering" },
                        { text: "Textures and injected UI", link: "/v3/textures-and-html-ui" },
                        { text: "Screens", link: "/v3/screens" },
                    ]
                },
                {
                    text: "Everything else",
                    items: [
                        { text: "Math", link: "/v3/math" },
                        { text: "Storage", link: "/v3/storage" },
                        { text: "System", link: "/v3/system" },
                        { text: "Media, sound and notifications", link: "/v3/media-sound-notifications" },
                        { text: "Integrations", link: "/v3/integrations" },
                    ]
                },
            ]
        }
    }
});
