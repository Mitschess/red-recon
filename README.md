# Red Recon

A modern real-time strategy game with classic sidebar controls. 19 G20 nations with their real equipment on land, in the air, and at sea, plus two fictional factions with strange technology. Play alone against the computer, or with up to 14 players over LAN and room codes.

## Running the game

Download the installer from the [Releases](https://github.com/Mitschess/red-recon/releases/latest) page. Windows 10 or 11, 64-bit.

- **`Red-Recon-Setup-2.0.0.exe`**: the installer. It installs for your Windows account without admin rights, adds shortcuts, and can be removed from Windows Settings > Apps.
- **`main.bat`**: runs the game from source. Needs Node.js.

The installer is not digitally signed yet, so Windows SmartScreen may warn you the first time on another PC.

**F11** or **Options > Graphics > Display mode** switches between full screen and a window. The first time you play, Windows may ask about the firewall for "Node.js JavaScript Runtime", which runs the match on your PC. Choose **Allow**, otherwise friends on the same Wi-Fi cannot join. Windows remembers it, also after updates.

Every player needs the same version of the game.

## Game modes

- **Story**: ten missions about a signal that should not have been answered. Rescue scientists, hold a bridge, sneak past patrols, and stop a walking mountain. Each mission has its own goals, a bonus objective, and three difficulty levels. Your progress is saved on your computer.
- **Skirmish**: against the computer. Each computer player has its own style: Balanced, Rusher, Turtle, Air force, Admiral, or a surprise.
- **Survival**: hold out against waves that keep growing, with a Behemoth every 5 waves. Alone or together with friends. Your best wave per map is saved.
- **Conquest**: a campaign on a world map. Every battle is for one territory. Territories give you more starting money, promoted units come along to the next battle, and other nations fight back.
- **Internet** and **Network**: with friends.

**Map editor** in the main menu lets you draw your own maps: land, water, roads, forests, minerals, bridges, and starting places. It warns you when a map cannot be played. Pick your map in the lobby like any other; friends who join receive it by themselves and can keep a copy.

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

The host can save a match from the **Esc** menu, and the game also saves by itself every two minutes. Continue it under **Saves and replays**; friends join again with the new room code. Finished matches are recorded there as replays, with playback speed, skipping, and a choice of player perspective. Story missions can be saved too. Saves and replays only open in the game version that made them.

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
| D | Deploy or pack up the base, dig in infantry, use a hero ability, unload. Shift + D: a transport unloads once it arrives |
| S, X, F | Stop, scatter, follow |
| G | Guard. With the cursor on a friend, protect that friend |
| A | Attack move |
| Z | Route. Click the first point again to patrol in a loop |
| Ctrl + click | Force fire, also with turrets |
| U, or double-click | Make a building primary |
| B | Place a beacon |
| O | Allied help: send or ask for money, troops, and units |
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

## National specials

Every nation has three things that nobody else can build. They have a gold card with the nation's flag in the panel, and the lobby shows them first when you pick a nation. Each one works differently: some burn the ground, freeze, stun, or throw enemies around, others are invisible, build free units, pay money, or make the whole army faster.

| Nation | Specials |
| --- | --- |
| United States | **Thumper Railgun Tank** (vehicle, $1,700): One slug flies through everything in its path. Line enemies up and hit them all with a single shot.<br>**Exosuit Trooper** (infantry, $600): Powered armor with a minigun. Cannot be run over and patches itself up all the time.<br>**Reaper Ground Station** (building, $2,200): Sends you a free combat drone every minute, up to two in the air at once. |
| Russia | **Solntsepyok** (vehicle, $1,900): Eight thermobaric rockets that leave the ground burning. Nobody stays in that area for long.<br>**Nuclear Power Plant** (building, $1,800): Enough power for a whole base. If it is destroyed it goes up in a nuclear blast that hits everyone nearby and leaves radiation behind. Build it away from your base.<br>**Krasukha Jammer** (defense, $1,300): Jams everything within 9 tiles. Enemies reload far slower, and enemy drones fall out of the sky. |
| China | **Drone Swarm Truck** (vehicle, $1,700): Launches six suicide drones that each pick their own target. Point defense can shoot them down.<br>**Dragon Breath Trooper** (infantry, $450): A flamethrower that melts infantry and buildings up close and sets the ground on fire. The fuel tank explodes when he dies.<br>**Great Wall Works** (building, $1,300): All defenses and walls cost 30% less and are built twice as fast. |
| Germany | **Maus II** (vehicle, $3,200): The heaviest tank ever built. Slow, but it takes a whole platoon to stop one. You can have two.<br>**Büffel Recovery Tank** (vehicle, $1,100): A rolling workshop. Repairs every vehicle within 4 tiles, free of charge, even in battle.<br>**Ruhr Steelworks** (building, $1,900): All your factories build vehicles and aircraft 35% faster. |
| France | **Foreign Legionnaire** (infantry, $250): Gets promoted five times as fast as anyone else. Veterans shoot harder and heal by themselves. Can dig in with D.<br>**Ariane Spaceport** (building, $2,000): A satellite passes over every 50 seconds and shows you the whole map for 8 seconds. With fog of war off, what it has seen stays visible.<br>**Maginot Turret** (defense, $1,300): Sinks into the ground when it is not firing and then takes only a quarter of the damage. |
| United Kingdom | **Nightwatch Stealth Tank** (vehicle, $1,450): Invisible until it fires or an enemy comes within 3 tiles.<br>**Highland Piper** (infantry, $450): Everyone within 5 tiles of the bagpipes moves 30% faster.<br>**DragonFire Laser** (defense, $1,500): A beam that gets hotter the longer it stays on one target, up to four times the damage. Hits aircraft and ground units. |
| Italy | **Draco Flak Tank** (vehicle, $1,300): A 76 mm rapid gun for aircraft and ground targets. Its shells burst in the air and hit the whole formation.<br>**Alpini Mortar Team** (infantry, $550): Artillery you can carry. Lobs shells over walls and from inside bunkers. Helpless up close.<br>**Maranello Racing Shop** (building, $1,500): Tunes every engine you own. All your ground vehicles drive 20% faster. |
| Japan | **Raijin Arc Walker** (vehicle, $1,600): Its lightning jumps to four more enemies nearby. The tighter they stand, the better.<br>**Shinobi** (infantry, $650): Invisible until an enemy is 2 tiles away. Kills any soldier with one strike of the blade. Useless against vehicles.<br>**Robotics Lab** (building, $1,700): Gives every vehicle, aircraft, and ship you own small repair robots that fix it anywhere on the map. |
| South Korea | **Hwacha II** (vehicle, $1,600): Twenty small rockets in under two seconds. Wipes out infantry, hardly bothers tanks.<br>**SGR Robot Sentry** (defense, $400): A cheap turret with its own battery. Needs no power and keeps firing in a blackout.<br>**Semiconductor Fab** (building, $2,000): Research runs 60% faster, and chip exports pay $5 every second. |
| India | **BrahMos Launcher** (vehicle, $2,100): A supersonic missile with a very long reach. Too fast for any point defense.<br>**Ghatak Berserker** (infantry, $420): The more he is hurt, the faster he runs and shoots. At his last breath he is more than twice as deadly.<br>**Thorium Reactor** (building, $1,500): A safe reactor that never explodes. Defenses within 9 tiles keep firing even when your base runs out of power. |
| Türkiye | **Ejderha Microwave Truck** (vehicle, $1,500): Microwaves shut down vehicles and turrets for 2 seconds per shot, and fry drones and helicopters.<br>**Kargu Operator** (infantry, $550): One soldier with a backpack of suicide drones. Hits tanks from far beyond their range.<br>**Dardanelles Gun** (defense, $2,600): A giant bombard with the longest reach of any gun turret. Its shells crush everything where they land. |
| Saudi Arabia | **Royal Guard** (infantry, $500): Carries the royal banner. Everyone within 5 tiles reloads 25% faster.<br>**Desert Oil Rig** (building, $1,900): Pumps $10 every second. Burns fiercely when it is destroyed. You can have two.<br>**Sandstorm Generator** (defense, $1,200): Whips up a private sandstorm. Enemy ground units within 7 tiles crawl at half speed. |
| Indonesia | **Reog Sonic Truck** (vehicle, $1,400): A wall of sound that throws infantry and light vehicles back and slows everything it hits.<br>**Jungle Raider** (infantry, $380): Invisible while standing next to trees, until he fires. Can dig in with D.<br>**Geothermal Plant** (building, $900): Clean power from the volcano. Its steam vents scald every enemy that comes close. |
| Australia | **Redback Minelayer** (vehicle, $850): Drops a hidden mine every few tiles while it drives. Carries six and makes a new one every 9 seconds. Never mines your own base.<br>**SASR Target Marker** (infantry, $450): Paints a target with a laser. For 8 seconds it takes 40% more damage from everyone.<br>**Flying Doctor Base** (building, $1,200): Heals all your infantry, anywhere on the map, all the time. |
| Canada | **Blizzard Cryo Tank** (vehicle, $1,400): Its cold spray slows enemies to half speed. Keep it on one target and the target freezes solid.<br>**Ranger Medic** (infantry, $400): Heals all infantry within 4 tiles, wherever they march.<br>**Arctic Warning Radar** (building, $1,300): Sees 21 tiles in every direction and exposes submarines, stealth units, and mines in that whole area. |
| Brazil | **Jararaca Venom Truck** (vehicle, $1,300): Lobs poison that hangs in the air for 8 seconds. Great for blocking a road.<br>**BOPE Breacher** (infantry, $450): Kicks the door in. One hit on a bunker or building throws everybody inside out, wounded.<br>**Ethanol Refinery** (building, $1,500): Cheap fuel. Vehicles, aircraft, and ships cost 15% less. |
| Argentina | **Cóndor Missile Launcher** (vehicle, $2,400): A ballistic missile with the longest range of any ground vehicle. Slow to reload. Point defense can stop it.<br>**Bolas Gaucho** (infantry, $350): Throws steel bolas that pin infantry and vehicles to the spot for 3.5 seconds.<br>**Pampas Ranch** (building, $1,200): Beef exports pay $6 every second, and well-fed recruits train 40% faster. Needs no power. |
| Mexico | **Luchador Ram Truck** (vehicle, $1,300): No gun, just a steel ram. Speeds up when it attacks and throws whatever it hits.<br>**Dinamitero** (infantry, $450): Throws bundles of dynamite. Tears down buildings, walls, and groups of infantry. Blows up when he dies.<br>**Jaguar Ambush Turret** (defense, $950): A hidden gun. Invisible until it fires or an enemy comes within 3 tiles. Needs no power. |
| South Africa | **Husky Demolisher** (vehicle, $1,200): Finds and clears every mine within 4 tiles. Its demolition gun flattens buildings and walls.<br>**Kimberley Diamond Mine** (building, $2,300): Digs up a batch of diamonds worth $600 every 40 seconds.<br>**Umkhonto Launch Cell** (defense, $1,700): Fires at four aircraft at the same time. |
| Noctis Directorate | **Soul Leech** (infantry, $550): Drinks the life out of its target and heals itself with it.<br>**Husk Shepherd** (vehicle, $1,500): Every soldier it kills gets up again and fights for you.<br>**Nightmare Spire** (building, $1,900): Every 9 seconds it fills the minds of four enemy units within 9 tiles with terror. They freeze for 3 seconds. |
| Orvex Colony | **Gravity Leech** (vehicle, $1,500): Drags its target closer with every shot and slows it down. Pulls artillery out of hiding.<br>**Hatchery** (building, $1,500): Hatches a free warrior every 22 seconds while fewer than five of its brood are alive.<br>**Shield Pylon** (defense, $1,400): Everything you and your allies own within 6 tiles takes 35% less damage. |

A dashed ring on the ground marks dangerous areas: orange is fire, green is poison, and yellow is radiation.

## Titans, monsters, and heroes

The **Titan forge** ($3,500, needs a research center) builds one war titan and up to two war beasts. Every nation has its own. Titans are as tall as a tower, everyone is warned when one is being built, and their reactor blows up when they fall. The host can turn titans and monsters off in the lobby.

Heroes come from the barracks, one at a time. Press **D** to use their ability, most of them at the cursor. The hover tank, combat walker, and gravity cannon come from the war factory.

| Nation | War titan | War beast | Hero (ability) | Hover tank, walker, gravity cannon |
| --- | --- | --- | --- | --- |
| United States | Colossus of Liberty | Iron Mastodon | **Commander Hale** (Orbital Lance) | M12 Skimmer, Ironclad, Sinkhole |
| Russia | Svyatogor | Mamont | **Major Zorin** (Battle Cry) | Buran, Kentavr, Omut |
| China | Xingtian | Nian | **General Lian** (Meteor Leap) | Cloud Tiger, Terracotta, Heavy Star |
| Germany | Barbarossa | Wollhorn | **Doktor Adler** (Nanite Swarm) | Schwebepanzer, Eisenritter, Schwarzstern |
| France | Charlemagne | Mammouth | **Capitaine Moreau** (Meteor Leap) | Mistral G, Gargouille, Abîme |
| United Kingdom | Gogmagog | Royal Tusker | **Agent Blackwood** (Ghost Protocol) | Kestrel, Green Knight, Maelstrom |
| Italy | Augustus | Elefante di Ferro | **Contessa Ferro** (Deep Freeze) | Aliante, Gladiatore, Vortice |
| Japan | Susanoo | Orochi | **Kagemaru** (Meteor Leap) | Type 30 Hayate, Oni, Kuroana |
| South Korea | Cheonwang | Imugi | **Captain Seo** (Call to Arms) | K5 Baram, Haetae, Geomeun Byeol |
| India | Meru | Vrishchika | **Rani Kavya** (Chain Storm) | Garuda, Yantra, Shunya |
| Türkiye | Tepegöz | Akrep | **Demir Usta** (Nanite Swarm) | Rüzgar, Yeniçeri, Girdap |
| Saudi Arabia | Al Jabbar | Aqrab | **Emir Rashid** (Orbital Lance) | Sarab, Al Haris, Al Hawiya |
| Indonesia | Gatotkaca | Komodo Rex | **Srikandi** (Ghost Protocol) | Garuda Laut, Bima, Batara Kala |
| Australia | Southern Cross | Megalania | **Dusty Callahan** (Call to Arms) | Mirage Runner, Bunyip, Black Billabong |
| Canada | Maple Colossus | Yukon Mammoth | **Sergeant Frost** (Deep Freeze) | Aurora, Sasquatch, Deep Winter |
| Brazil | Mapinguari | Tityus | **Capitã Onça** (Meteor Leap) | Beija-flor, Curupira, Boiúna |
| Argentina | Patagón | Alacrán | **Comandante Luna** (Battle Cry) | Pampero, Centinela, Remolino |
| Mexico | Quinametzin | Centruro | **El Relámpago** (Chain Storm) | Colibrí, Tecuani, Cenote |
| South Africa | Inkosi | Skerpioen | **Nomvula** (Call to Arms) | Springbok, Ndlovu, Kimberley |
| Noctis Directorate | The Hollow King | Grave Hydra | **Lady Morwen** (Possession) | Ossuary, Null Star |
| Orvex Colony | Abyssal Mother | Burrow Leviathan | **Prince Xhul** (Spore Eruption) | Reef Stalker, Void Bladder |

## Stolen technology

Send an engineer into an enemy building and you get the building **and** the technology of the nation that made it, for the rest of the match.

| Captured building | What you can build from then on |
| --- | --- |
| Barracks | Their infantry |
| War factory, Titan forge | Their vehicles |
| Airfield | Their aircraft |
| Shipyard | Their ships |
| Base | Their buildings and defenses |
| Research center | All research they have finished, right away |

## Allied help

Press **O** in a team match. Send money or hand over the selected units, and they belong to your friend. You can also ask your team for money, for troops at a place on the map, or for units to keep. Friends answer with one click, and computer allies answer by themselves. Computer allies also ask you for help when they are in trouble.

## At sea

| Ship or building | Role |
| --- | --- |
| Missile boat | Small, cheap, and the fastest. Its missiles hurt big ships. |
| Mine warfare ship | Drops hidden naval mines and clears enemy mines within 4 tiles. |
| Explosive sea drone | Races at a ship or a building on the shore and blows itself up. |
| Battleship | Three triple gun turrets. Weak against submarines and aircraft. You can have two. |
| Sea fort | A gun turret in open water with missiles for aircraft and a sonar. |
| Naval minefield | Hidden from ships and submarines until they hit it. |
| Oil platform | Neutral. Keep ships nearby to take it. Pays $18 every second. |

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

Measured with version 2.0.0 on an RTX 3050 Laptop at 1920x1080 with 180 units fighting on screen: Low to High 60 fps, Very high 37 fps, Ultra realistic 33 fps.

## Notes

- Some equipment is still on order, still a prototype, or already retired. Some is simplified for balance.
- Saudi Arabia and Mexico have no submarines.
- Titans, monsters, heroes, and the story are fiction.
- Models, textures, maps, and music were made for this game. Announcer voices use the English voices built into Windows.

## For developers

- `npm test` runs all tests.
- `node aplikasi/buat-exe.mjs` rebuilds `Red Recon.exe`, then `node aplikasi/buat-installer.mjs` rebuilds the installer.
