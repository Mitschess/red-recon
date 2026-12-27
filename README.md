# Red Recon

A modern real-time strategy game with classic sidebar controls. 19 G20 nations with their real equipment on land, in the air, and at sea, plus two fictional factions with strange technology. Play alone against the computer, or with up to 14 players over LAN and room codes.

## Running the game

Download the installer from the [Releases](https://github.com/Mitschess/red-recon/releases/latest) page. Windows 10 or 11, 64-bit.

- **`Red-Recon-Setup-1.3.0.exe`**: the installer. It installs for your Windows account without admin rights, adds shortcuts, and can be removed from Windows Settings > Apps.
- **`main.bat`**: runs the game from source. Needs Node.js.

The installer is not digitally signed yet, so Windows SmartScreen may warn you the first time on another PC.

**F11** or **Options > Graphics > Display mode** switches between full screen and a window. The first time you play, Windows may ask about the firewall for "Node.js JavaScript Runtime", which runs the match on your PC. Choose **Allow**, otherwise friends on the same Wi-Fi cannot join. Windows remembers it, also after updates.

Every player needs the same version of the game.

## Game modes

- **Skirmish**: against the computer.
- **Survival**: hold out against waves that keep growing, with a Behemoth every 5 waves. Alone or together with friends. Your best wave per map is saved.
- **Conquest**: a campaign on a world map. Every battle is for one territory. Territories give you more starting money, promoted units come along to the next battle, and other nations fight back.
- **Internet** and **Network**: with friends.

## Playing together

1. Host: **Network** (same Wi-Fi) or **Internet**, then **Create room**. You get a 5-letter code. **Survival** opens a room right away.
2. Friends: open the same menu, pick the room from the list or type the code.
3. The host picks the map. The map decides how many players fit, so choose a bigger one before more friends join.
4. To only watch, choose **Watch** instead of **Join**, also while a match is running, or **Watch only** inside the room. Spectators (up to 8) take no seat, see the whole map, and cannot give orders. The host can turn them off in the room settings.

| Players | Maps |
| --- | --- |
| 2 | Coral Strait, Frozen Lake, Steel Plains, Red Canyon |
| 4 | Four Corners, Maelstrom, Ring of Fire, Desert Fortress, Spice Islands, Snow Valley |
| 8 | World War, Middle Sea, Great Desert, North Pole |
| 12 | Arctic Circle, Silk Road |
| 14 | Total War, Shattered Ocean, Superpowers |

There are random maps too. Empty places can be filled by the computer. A player who drops out can rejoin their army; after 45 seconds the computer takes over until they are back.

Internet codes use the free Cloudflare Tunnel and ntfy.sh services, so the host needs an internet connection.

## Saves and replays

The host can save a match from the **Esc** menu, and the game also saves by itself every two minutes. Continue it under **Saves and replays**; friends join again with the new room code. Finished matches are recorded there as replays, with playback speed, skipping, and a choice of player perspective. Saves and replays only open in the game version that made them.

## Chat and voice

- **Chat**: **Enter** for everyone, **Backspace** for your team.
- **Voice**: press **V** once to turn on the microphone. Then hold **V** to talk to everyone or **C** to talk to your team.
- **Options > Voice chat**: always-on mode, microphone choice, volume, and muting players.
- Voice goes through the host's computer and is not recorded. Players do not see each other's IP address.
- In a browser the microphone only works over https or on the host computer. In the app it always works.

## Keys

All of them can be changed in **Options > Keyboard**.

| Key | Action |
| --- | --- |
| Q, W, E, R, I | Buildings, defenses, infantry, vehicles and ships, research |
| K, L | Repair, sell |
| D | Deploy or pack up the base, dig in infantry, unload. Shift + D: a transport unloads once it arrives |
| S, X, F | Stop, scatter, follow |
| G | Guard. With the cursor on a friend, protect that friend |
| A | Attack move |
| Z | Route. Click the first point again to patrol in a loop |
| Ctrl + click | Force fire, also with turrets |
| U, or double-click | Make a building primary |
| B | Place a beacon |
| P, T, Y | Select all combat units, same type, veterans |
| N, M | Next unit, previous unit |
| H, Space | Go to base, go to the last event |

## Buildings

- **Each building works on its own.** Two war factories build two vehicles at once. Double-click one to make it primary, and every unit of that kind comes out there.
- **Side by side**: some buildings connect when they touch and give a bonus, such as more power or faster assembly. The bonus is shown while you place them.
- **Air base**: jets take off and land on the runway, except vertical take-off types. **Airfield extensions** that touch the base add parking spots.
- **Walls, gates, and mines**: drag to place a line. Gates open only for your team.
- **Garrison**: infantry can enter bunkers and city buildings and fire from inside.
- **Field hospital**: heals infantry within 5 tiles.
- **Research center**: sells upgrades, and lets you pick one of three doctrines for the rest of the match.

| Doctrine | Effect |
| --- | --- |
| Blitz | Ground vehicles move 20% faster, fire 8% faster, and are built 15% faster. |
| Fortress | Buildings take 28% less damage. Defenses hit 25% harder and reach farther. Construction is 20% faster. |
| Air Supremacy | Aircraft are faster, tougher, and hit 15% harder. Jets rearm almost twice as fast and are built 25% faster. |

## Defenses

| Defense | Good against |
| --- | --- |
| Machine gun turret, Battle bunker | Infantry |
| Anti-tank tower, Minefield | Vehicles |
| Artillery battery | Ground targets far away that something of yours can see. Cannot fire up close. |
| Air defense battery | Aircraft |
| Point defense | Missiles, rockets, and shells. Shoots down one per second, aimed at anything within 6 tiles. |
| Coastal battery | Ships and submarines. Has to stand near water. |

## Transports

Select units, then click the transport. It comes to them, and **D** unloads.

| Transport | Space |
| --- | --- |
| Infantry fighting vehicle, Amphibious vehicle | 4 infantry |
| Assault tank | 5 infantry, who fire out of it while it drives |
| Troop carrier | 8 infantry |
| Transport helicopter | 10 spaces: a tank takes 8, a troop carrier 6, a light vehicle 4, infantry 1. Lands to load and unload, and can be hit by tanks while it is on the ground. |
| Landing ship | 32 spaces: 4 tanks, 8 light vehicles, or 32 infantry. Loads and unloads at the shore. |

When a ground transport is destroyed, the infantry inside get out. A helicopter or ship that goes down takes everyone with it.

## The battlefield

- **Territory points**: keep units next to a city hall or radio station to capture it. City halls pay money, radio stations reveal their surroundings and speed up support powers. Engineers capture oil derricks.
- **Weather and night** reduce how far everyone sees. Explored ground stays visible, unless the host turns on **Fog returns**.
- **Trees** fall to explosions and gunfire and open new paths. **Bridges** can be damaged and collapse. Repair them with an engineer, an MCV, or the repair tool (**K**, then click the bridge) while something of yours is nearby. A collapsed bridge costs $500.
- Transports carry troops, aircraft carriers carry jets, and idle units attack enemies that come close.

## Generals

| General | Always | Ability |
| --- | --- | --- |
| Gen. Holt, Armor | Tanks take 8% less damage. | **Field Repair**: Instantly restores 60% health to every friendly vehicle and soldier in the area. |
| Gen. Vasquez, Air | Aircraft fly 8% faster. | **Carpet Bombing**: Three bombers drop 18 bombs in a line across the target. |
| Gen. Okafor, Defense | Buildings take 8% less damage. | **Aegis Field**: Friendly units and buildings in the area take 75% less damage for 12 seconds. |
| Gen. Lindqvist, Economy | All income is 6% higher. | **War Bonds**: Pays out $2,500 at once. |
| Gen. Mori, Electronic warfare | Every unit sees 1 tile farther. | **EMP Pulse**: Shuts down enemy vehicles, defenses, and power in the area for 10 seconds. |
| Gen. Petrov, Assault | Infantry moves 8% faster. | **Rally**: Friendly units in the area move 25% faster and fire 40% faster for 15 seconds. |

## Strange technology

- **Noctis Directorate**: takes over enemy units with mind control. The units return when their controller dies. Jets and Noctis units are immune.
- **Orvex Colony**: aliens. Their units have shields that recover after 5 seconds without damage, and their vehicles hover over land and sea. EMP shuts the shields down.

## Superweapons

They can be turned off in the lobby. Each nation has one, and most are fictional.

| Nation | Superweapon | What it does |
| --- | --- | --- |
| United States | Thor Rods | A satellite drops 7 tungsten rods from orbit. Each one punches through the most expensive target in the area. |
| Russia | RS-28 Sarmat | An intercontinental missile whose 8 warheads spread over a very wide area. |
| China | Thunder Dragon | An artificial storm covers the sky and strikes the area with 36 lightning bolts over 9 seconds. |
| United Kingdom | Bells of Avalon | Three giant sound waves crack every building in the area. Units take half as much. |
| France | Soleil Noir | A small black hole drags every unit to its center, then collapses. |
| Germany | Maulwurf Drills | 5 drilling machines tunnel underground and blow up right below the most expensive buildings. |
| Italy | Archimedes Mirror | An orbital mirror focuses the sun into a column of light that sweeps and burns the area. |
| Japan | Raijin Railgun | 10 naval railgun shots. They always hit the toughest unit or building in the area. |
| South Korea | Hyunmoo Quake | A seismic trigger shakes the ground for 7 seconds. Buildings crack badly and vehicles take damage too. |
| India | Trishula Agni | Three orbital beams spiral toward one point and explode when they meet. |
| Türkiye | Kargu Swarm | 30 kamikaze drones spread out and hunt everything in the area. |
| Saudi Arabia | Wrath of the Haboob | A giant sand tornado crosses the area, dragging units and tearing buildings apart. |
| Indonesia | Krakatoa Eruption | A volcano rises at the target, throws out 24 lava bombs, and melts whatever stands near the crater. |
| Australia | Ghost Bat Squadron | 9 MQ-28 combat drones sweep the area and hit the most dangerous targets first. |
| Canada | Aurora Storm | An artificial aurora shuts down every machine, defense, and power plant in the area for 28 seconds. Destroys nothing. |
| Brazil | ASTROS Rain | 44 ASTROS rockets flood the area over 6 seconds. |
| Argentina | Breath of the Pampero | A fuel cloud spreads over the area and ignites all at once. What is left burns for 5 more seconds. |
| Mexico | Brigada Paracaidista | A full airborne brigade with fighting vehicles lands wherever you want. |
| South Africa | Karoo Meteors | A gravity tractor pulls 15 burning meteors down on one area. |
| Noctis Directorate | Mass Domination | Every enemy unit in the area becomes yours forever, and buildings crack. Other Noctis units are immune. |
| Orvex Colony | Orvex Mothership | A mothership hovers over the target and sweeps the area with a heat ray for 9 seconds. |

## Graphics

**Options > Graphics**: Low, Medium, High (default), Very high, Ultra realistic. Every part can be set on its own. Changes to model detail apply after a restart.

Measured with version 1.1.0 on an RTX 3050 Laptop at 1920x1080 with 180 units fighting on screen: Low to High 60 fps, Very high 43 fps, Ultra realistic 33 fps.

## Notes

- Some equipment is still on order, still a prototype, or already retired. Some is simplified for balance.
- Saudi Arabia and Mexico have no submarines.
- Models, textures, maps, and music were made for this game. Announcer voices use the English voices built into Windows.

## For developers

- `npm test` runs all tests.
- `node aplikasi/buat-exe.mjs` rebuilds `Red Recon.exe`, then `node aplikasi/buat-installer.mjs` rebuilds the installer.
