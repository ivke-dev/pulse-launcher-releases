/* Pulse Assistant: finds the written answer that fits a question. Runs on this page only, nothing typed is sent anywhere.
   A topic: q = the question, k = beginnings of words people use for it (English and Serbian, without č ć š ž đ), a = the answer. */
const ISSUES = 'https://github.com/ivke-dev/pulse-launcher-releases/issues';
const TOPICS = [
  { id: 'what', q: 'What is Pulse?', k: 'pulse launcher what sta about explain objasni sluzi corporation program aplikacij who made ko napravi vlasnik',
    a: '<p>Pulse Launcher is a free program for Windows. It puts your games from Steam, Epic, GOG, EA, Ubisoft and Battle.net in one library, starts them and measures how long you really play.</p><p>It also has friends and chat, Pulse Points, a store, a market and a Big Picture mode for the TV.</p>', next: 'install free stores' },
  { id: 'install', q: 'How do I install Pulse?', k: 'install instal download skini skine skinu skid preuz setup get start begin pocet poce pulse launcher',
    a: '<ol><li>Press <b>Download</b> at the top of this site and open PulseLauncherSetup.exe.</li><li>Choose where your games are, or let Pulse look for them.</li><li>Create your Pulse account and save the recovery code.</li></ol>', next: 'smartscreen system account' },
  { id: 'smartscreen', q: 'Windows or my antivirus warns about Pulse', k: 'warning warns upozor smartscreen blue plav protected unknown publisher virus antivirus defender malware trojan safe sigur bezbed blocked blokira run anyway windows',
    a: '<p>Pulse has no publisher certificate yet, so Windows may say it does not recognise the app. If you downloaded the file from this site, choose <b>More info</b>, then <b>Run anyway</b>.</p><p>If your antivirus stops it, leave the antivirus on and <a href="' + ISSUES + '">tell us</a> its name and the message it shows. Never open a Pulse file you got somewhere else.</p>', next: 'install report' },
  { id: 'system', q: 'What does my PC need?', k: 'requirement system needs zahtev windows version verzij 7 8 10 11 32 64 bit mac macos linux laptop support podrz work radi',
    a: '<p>Windows 10 or 11, 64-bit. There is no version for Mac or Linux. On your phone you can use the <a href="app/">Pulse app</a> for Pulse Guard, friends and the Market.</p><p>Pulse draws its window with Microsoft Edge WebView2. Most PCs already have it. If yours does not, Pulse tells you and opens the Microsoft download page.</p>', next: 'install notopen' },
  { id: 'free', q: 'Is Pulse free?', k: 'free besplat cost kosta price cena pay plac money novac pare euro real prav subscription pretplat',
    a: '<p>Yes, Pulse is free. Pulse Points are earned by playing, and the balance in € inside Pulse is virtual: you cannot buy it or pay it out with real money.</p>', next: 'points balance' },
  { id: 'notopen', q: 'Pulse does not open or crashes', k: 'open otvar otvor upal pali pokre start launch crash rusi pada padne srus gasi frozen freez zamrz stuck zaglav black crn white screen ekran error gresk not ne nece working radi loading ucit broken problem fix popravi',
    a: '<ol><li>Open Task Manager, end every <b>PulseLauncher</b> you see and start Pulse again.</li><li>Restart the PC.</li><li>Download the newest version from this site and install it over the old one. You do not have to remove it first.</li></ol><p>Still not working? Send us <b>launcher.log</b>. Paste <code>%APPDATA%\\PulseLauncher</code> in the File Explorer address bar to find it.</p>', next: 'report smartscreen server' },
  { id: 'server', q: 'Could not reach the Pulse server', k: 'server reach connect konekc povez offline internet network mrez maintenance odrzav down online',
    a: '<p>Check your internet connection, then press Refresh at the top of Pulse. If a firewall or VPN is on, try once without the VPN.</p><p>When we work on Pulse, the launcher shows a maintenance message and when it will be back.</p>', next: 'notopen report' },
  { id: 'account', q: 'How do I create an account?', k: 'create kreir napravi register registr signup sign up account nalog akaunt profile new nov email mejl steam need treba',
    a: '<p>Open Pulse and choose <b>Create an account</b>. You need a username (3 to 20 letters, numbers or _) and a password with at least 8 characters. No email and no Steam account.</p><p>Pulse then shows a recovery code once. Save it, because it is the only way back in if you forget the password.</p>', next: 'forgot switch pcs' },
  { id: 'login', q: 'I cannot sign in', k: 'login log signin sign in prijav uloguj ulogov logov wrong pogres cannot cant ne mogu tries username account nalog slow',
    a: '<ul><li><b>Wrong username or password:</b> check Caps Lock. Use the username you signed up with, not the name on your profile.</li><li><b>Too many tries:</b> wait 15 minutes and try again.</li><li><b>Approve on your phone:</b> Pulse Guard is on. Open the Pulse app and tap Approve, or type its code.</li><li><b>Signed out by itself:</b> your password was changed, or “Remember me on this PC” was off.</li></ul>', next: 'forgot lostcode server' },
  { id: 'forgot', q: 'I forgot my password', k: 'forgot forget zaborav password lozink sifr passwrod reset change promen recover recovery povrat',
    a: '<p>On the sign-in screen choose <b>Forgot password?</b> and enter your username, your recovery code and a new password. You get a new recovery code, and every PC is signed out.</p><p>This is also how you change a password you still know.</p>', next: 'lostcode login' },
  { id: 'lostcode', q: 'I lost my recovery code', k: 'lost izgub lose recovery oporav dont nemam have find nadj',
    a: '<p>Pulse shows the code once and stores it in a form nobody can read back, so we cannot look it up for you. If you are still signed in on a PC, stay signed in there.</p><p>Without the password and the code, nobody can open the account.</p>', next: 'forgot account' },
  { id: 'switch', q: 'How do I switch accounts or sign out?', k: 'switch promen prebac change another drug second accounts nalog signout logout out odjav izlog remember zapamti remove ukloni shared',
    a: '<p>Click your name at the top and choose <b>Switch account</b> or <b>Sign out of account</b>. Accounts you used on this PC are listed with their picture.</p><p>On a shared PC turn off <b>Remember me on this PC</b> when you sign in. Pulse then signs you out when you close it.</p>', next: 'account pcs' },
  { id: 'pcs', q: 'Can I use my account on another PC?', k: 'another drug drugom pc computer racunar komp transfer preneti prebaci move laptop same isti two dva device sync',
    a: '<p>Yes. Install Pulse there and sign in. Your points, level, badges, shop items and friends come with you. The list of games and the daily statistics stay on each PC.</p>', next: 'switch install' },
  { id: 'delete', q: 'How do I delete my account?', k: 'delete obris brisa izbris remove account nalog data podat gdpr',
    a: '<p>Pulse has no button for that yet. Ask the Pulse team on <a href="' + ISSUES + '">GitHub Issues</a> and give only your Pulse ID (Settings, About). That page is public, so never post your password or recovery code.</p>', next: 'privacy uninstall' },
  { id: 'uninstall', q: 'How do I remove Pulse from my PC?', k: 'uninstall deinstal remove ukloni obris delete pulse launcher pc program',
    a: '<p>Open Windows <b>Settings, Apps, Installed apps</b>, find Pulse Launcher and choose Uninstall. Your account stays on the server, so you can come back later.</p>', next: 'delete uninstallgame' },
  { id: 'stores', q: 'Which launchers does Pulse support?', k: 'steam epic gog ea origin ubisoft uplay battle battlenet blizzard xbox gamepass riot valorant league lol minecraft roblox launchers support podrz which koj library bibliotek',
    a: '<p>Pulse finds installed games from Steam, Epic Games, GOG, EA app, Ubisoft Connect and Battle.net. Each game still starts through its own launcher.</p><p>For anything else, such as Minecraft or a Riot game, use <b>Add a game</b> and choose its .exe file.</p>', next: 'missing addgame' },
  { id: 'missing', q: 'A game is missing from my library', k: 'missing fali nema nedosta find nalaz nadje pronadj detect vidi see show prikaz game games igr igric library bibliotek scan rescan sken steam epic',
    a: '<ol><li>The game must be installed on this PC. Pulse does not list games you only own.</li><li>Press the round refresh button in the Library to scan again.</li><li>Check the <b>Hidden</b> tab.</li><li>If Steam or Epic is in an unusual folder, set it in <b>Settings, Game libraries</b>.</li><li>Otherwise use <b>Add a game</b> and choose the .exe file.</li></ol>', next: 'addgame stores' },
  { id: 'addgame', q: 'How do I add a game myself?', k: 'add doda custom exe own svoj game igr igric manual rucno shortcut name ime',
    a: '<p>In the Library press <b>Add a game</b>, choose the game’s .exe file and give it a name. Pulse then starts it and counts your time like any other game.</p>', next: 'missing rightclick' },
  { id: 'gamestart', q: 'A game does not start', k: 'game games igr igric start launch pokre pokrec upal gasi play igrat doesnt nece wont not ne',
    a: '<ol><li>Start the game from its own launcher once. If it fails there too, repair it there.</li><li>Games from Steam, Epic and others need their launcher installed and signed in.</li><li>For a game you added, right-click it, open <b>Properties</b> and check that its .exe file still exists.</li></ol>', next: 'rightclick report' },
  { id: 'rightclick', q: 'How do I hide, rename or favorite a game?', k: 'hide sakri hidden rename preimen favorite omilj favourite private privat properties launch options opcij shortcut desktop precic right click desni',
    a: '<p>Right-click the game. You can add it to favorites, and under <b>Manage</b> hide it, mark it as private or put a shortcut on the desktop. <b>Properties</b> has launch options, the overlay switch and a custom name.</p><p>Friends do not see when you play a private game.</p>', next: 'missing uninstallgame' },
  { id: 'uninstallgame', q: 'How do I uninstall a game?', k: 'uninstall deinstal remove obris ukloni delete game games igr igric space',
    a: '<p>Right-click the game and choose <b>Manage, Uninstall</b>. Steam asks you to confirm. Pulse Store games are removed by Pulse, and you can download them again. For other games use their own launcher.</p>', next: 'downloadfolder rightclick' },
  { id: 'hours', q: 'My playtime looks wrong', k: 'hour hours sati sat playtime time vreme vrijeme wrong low count broji meri mjeri track statist stats missing manje played igrao',
    a: '<p>Pulse counts only while it is running. Turn on <b>Start with Windows</b> in Settings, General, so it never misses a session. For Steam games the library also shows the hours Steam recorded.</p><p>Statistics show your last 14 days and your top five games this month.</p>', next: 'points tray' },
  { id: 'points', q: 'How do I get Pulse Points?', k: 'points point poen poene bodov coins coin novcic earn zarad get dobij dobi more vise 100 minutes shop spend',
    a: '<p>Every 30 minutes in any game gives 100 Pulse Points, so one hour is 200. Pulse must be running to count the time. The Pulse team can also give points or send codes.</p><p>Spend them in the Points Shop (under Store) or on games in the Pulse Store.</p>', next: 'shop redeem hours' },
  { id: 'shop', q: 'What can I buy in the Points Shop?', k: 'shop prodavnic buy kupi kupov item items background pozadin theme tema frame okvir avatar animated mini christmas bozic snow sneg snijeg skin customize look apply stavi',
    a: '<p>Profile backgrounds, avatar frames, animated avatars, mini profiles, name styles and launcher themes. Open <b>Store, Points Shop</b>, press Unlock, then Apply. Everything you own is under <b>My Items</b> and in Profile, Inventory.</p>', next: 'points namestyle' },
  { id: 'namestyle', q: 'How do I get a colored name?', k: 'name ime nick nickname style stil color colored boj glow glitch gold zlatn rainbow neon custom',
    a: '<p>Name styles give your name its own colors, with movement, glow or glitch. Get them in the Points Shop, on the Market or with a code. Then put one on in <b>Edit Profile, Name Style</b>.</p>', next: 'redeem profile' },
  { id: 'redeem', q: 'How do I use a code?', k: 'redeem iskorist code kod kodov kupon coupon gift key unesi ukuca enter invalid expired istek used iskoriscen',
    a: '<p>Open <b>Store, Redeem a code</b> (also in the menu behind the Pulse logo) and paste the code. It can give points, a game, a discount, balance or a name style.</p><p>“Already used” means you redeemed it before, or too many players did. After too many wrong codes, wait an hour.</p>', next: 'namestyle points' },
  { id: 'balance', q: 'How do I get balance?', k: 'balance balans stanje euro money novac pare wallet novcanik topup uplat dopun withdraw isplat add real not enough',
    a: '<p>Balance is virtual money inside Pulse. You get it from the Pulse team, from codes or by selling on the Market. It cannot be bought or paid out with real money.</p>', next: 'market redeem store' },
  { id: 'store', q: 'How do I buy and install a Pulse Store game?', k: 'store prodavnic buy kupi kupov game igr igric cart korp checkout gift poklon wishlist discount popust own instal locate',
    a: '<p>Open a game in the Store and pay with Pulse Points or balance, depending on its price. Then press <b>Install</b>: Pulse downloads it, unpacks it and finds the game. If Play does not work, use <b>Locate game (.exe)</b> on its page.</p><p>At checkout you can also choose <b>This is a gift</b> for a friend.</p>', next: 'downloads balance' },
  { id: 'market', q: 'How do I sell on the Market?', k: 'market marketplace sell prodaj prodat prodav skin trade trguj trejd listing list item inventory inventar fee provizij price cena',
    a: '<ol><li>Turn on Pulse Guard in <b>Settings, Security</b>.</li><li>Open Profile, Inventory, pick the item and choose <b>Sell</b>, or go to Community, Market, Sell.</li><li>Set a price from €0.01 to €1000 in Pulse balance.</li></ol><p>Pulse keeps 5% of each sale. You can sell items from the Pulse team or the Market, Pulse Store games, and backgrounds or avatar frames you make yourself. Steam items can only be sold on Steam.</p>', next: 'guard chart balance' },
  { id: 'chart', q: 'What does the price chart show?', k: 'chart graph grafik grafikon candle svec price cena history istorij red crven green zelen rise raste fall statist',
    a: '<p>Every candle is one part of the time you chose: green when the price rose, red when it fell. The bars below show how many were sold. It uses real sales only, so it is empty until the first one.</p>', next: 'market' },
  { id: 'guard', q: 'What is Pulse Guard?', k: 'guard 2fa two factor authenticator autentif google code kod security bezbedn sigurn protect zastit phone telefon approve odobr number broj lost izgub',
    a: '<p>Your phone protects your account. The <a href="app/">Pulse app</a> asks you to approve every sign-in and everything you buy or sell on the Market. It also shows a code that works without internet.</p><p>To turn it on, open the app on your phone, sign in and choose <b>Turn on Pulse Guard</b>. You need Pulse 0.1.19 or newer on your PC.</p><p><b>Lost your phone?</b> Choose “Forgot password?” in Pulse and use your recovery code. That turns Pulse Guard off.</p>', next: 'app market report' },
  { id: 'app', q: 'Is there a phone app?', k: 'app apps aplikacij phone telefon mobil mobile android ios iphone ipad apk store play home screen install instal',
    a: '<p>Yes, for Android and iPhone. <b>Android:</b> download <a href="Pulse.apk" download>Pulse.apk</a> on your phone, open it and allow the install. <b>iPhone:</b> open <a href="app/">the Pulse app</a> in Safari, tap Share, then “Add to Home Screen”.</p><p>It has Pulse Guard, friends and chat, the Market and news. Games still run on your PC.</p>', next: 'guard friends' },
  { id: 'hacked', q: 'Someone else got into my account', k: 'hack hakov ukra ukrao stole stolen steal someone neko account nalog ulazi security',
    a: '<ol><li>On the sign-in screen choose <b>Forgot password?</b> and set a new password with your recovery code. This signs out every PC and gives you a new code.</li><li>Turn on Pulse Guard in <b>Settings, Security</b>, so nobody can sell your items without your phone.</li></ol><p>The Pulse team never needs your password or recovery code. Do not give them to anyone.</p>', next: 'forgot guard report' },
  { id: 'inventory', q: 'My inventory is empty or Steam items are missing', k: 'inventory inventar steam item items empty prazan prazn skin skins cs2 csgo dota achievement achievements postignuc missing showing',
    a: '<p>Profile, Inventory has three tabs: your Pulse items, achievements and Steam items. The Steam tab shows the Steam account used on this PC, so sign in to Steam there once.</p><p>Steam sometimes limits how often a program may ask. Pulse then shows the last saved copy and tries again later.</p>', next: 'market shop' },
  { id: 'slow', q: 'Pulse is slow or uses a lot of memory', k: 'slow spor lag laggy laguje lagg stutter secka seck ram memory memorij cpu procesor performance heavy fps freez',
    a: '<ol><li>Turn off <b>See-through window</b> in Settings, Appearance. The blur costs the most on older PCs.</li><li>Turn on <b>Hide Pulse after launching a game</b> in Settings, General.</li><li>Restart Pulse and check that you have the newest version.</li></ol>', next: 'update report' },
  { id: 'language', q: 'Which languages does Pulse have?', k: 'language languages jezik srpsk serbian hrvatsk bosansk english englesk translat prevod german deutsch',
    a: '<p>Pulse and this site are in English only. You can ask me in Serbian too, but my answers are in English.</p>', next: 'report what' },
  { id: 'friends', q: 'How do I add friends and chat?', k: 'friend friends prijatel drug drugar add doda chat cet dopis message poruk id request zahtev invite pozov send posalji',
    a: '<p>Press <b>+</b> in the friends column on the right and enter a name, username or Pulse ID. Yours is in Settings, About. When your friend accepts, click them to chat. You can send pictures too.</p>', next: 'groups private overlay' },
  { id: 'groups', q: 'How do I make a group or clan tag?', k: 'group grup clan klan tag create napravi join pridruz uclan password team tim',
    a: '<p>Open <b>Community, Groups</b> and create one with a name and a tag of 1 to 8 letters or numbers. The owner can change the picture, banner and color, and lock the group with a password. Choose the tag next to your name in Edit Profile.</p>', next: 'friends profile' },
  { id: 'profile', q: 'How do I change my profile?', k: 'profile profil edit uredi izmen change promen picture slik avatar name ime username bio summary opis showcase badge background',
    a: '<p>Click your name at the top and choose <b>Edit profile</b>. You can change your name, picture, summary, background, frame, name style, featured badge and showcases.</p><p>Changing the name on your profile does not change the username you sign in with.</p>', next: 'shop namestyle levels' },
  { id: 'levels', q: 'How do levels and badges work?', k: 'level levels nivo xp experience iskust badge badges bedz znack rank tier months purchases',
    a: '<p>Every 500 XP is a new level. XP comes from badges: the <b>Purchases</b> badge grows when you buy things in Pulse, <b>Months on Pulse</b> grows every month, and the Pulse team gives out others.</p>', next: 'profile points' },
  { id: 'overlay', q: 'The overlay does not open in a game', k: 'overlay overlej shift tab shortcut precic ingame game igr fullscreen borderless anticheat cheat ',
    a: '<p>Press <kbd>Shift</kbd> <kbd>Tab</kbd> while a game that Pulse knows is running. If nothing shows:</p><ul><li>Set the game to borderless or windowed mode.</li><li>Steam uses the same keys. Choose another shortcut in <b>Settings, In-game overlay</b>.</li><li>Check that the overlay is on there and in the game’s Properties.</li></ul><p>Nothing is added to the game itself, so it is made to be safe with anti-cheat.</p>', next: 'bigpicture report' },
  { id: 'bigpicture', q: 'How does Big Picture work?', k: 'big picture tv televiz controller kontroler dzojstik joystick gamepad pad fullscreen couch xbox playstation ps5',
    a: '<p>Press the screen button at the top of Pulse, or Menu on a controller. Move with the D-pad or left stick, <b>A</b> selects, <b>B</b> goes back and <b>LB</b> / <b>RB</b> switch tabs. Arrows, Enter and Esc work too.</p>', next: 'overlay' },
  { id: 'downloads', q: 'A download failed or is slow', k: 'download downloads skida skid preuz failed fail slow spor speed brzin stuck stao staje stoji stopped retry pause pauz error gresk unpack raspak rar zip disk space mest mjest dovolj enough',
    a: '<ul><li><b>Connection lost:</b> press Retry. Pulse continues where it stopped.</li><li><b>Slow or waiting:</b> open the gear on the Downloads page. Check the speed limit, the allowed hours and “pause while you play”.</li><li><b>Not enough disk space:</b> free some space or choose another folder.</li><li><b>“Opens a web page”:</b> the link must lead straight to a .zip, .rar, .7z or .exe file.</li></ul>', next: 'downloadfolder store report' },
  { id: 'downloadfolder', q: 'Where do downloaded games go?', k: 'folder folderu path putanj lokacij location where gde gdje drive disk directory change promen download skida install move',
    a: '<p>Open Downloads, press the gear and choose <b>Download folder</b>. Pick any folder or drive and Pulse makes a “Pulse Games” folder in it. Games you already have stay where they are and keep working.</p>', next: 'downloads uninstallgame' },
  { id: 'look', q: 'How do I change the look or transparency?', k: 'look izgled color boj appearance transparent transparenc provid blur blurred zamuc mutn glass stakl background pozadin dark tamn theme tema settings podesav',
    a: '<p>Open <b>Settings, Appearance</b> for the background color and the transparency. Launcher themes are in the Points Shop.</p><p>The blur needs a recent Windows 11 with <b>Transparency effects</b> on (Windows Settings, Personalization, Colors). Other PCs show a solid color.</p>', next: 'shop tray' },
  { id: 'tray', q: 'Start with Windows, tray, sounds and notifications', k: 'startup boot autostart automatically automatsk start windows tray minimize close background pozadin notification obavest notifikac sound zvuk mute settings podesav disable iskljuc',
    a: '<p>All of these are in <b>Settings, General</b>: start with Windows, keep Pulse next to the clock when you close it, the notification sound, and hiding Pulse while you play.</p>', next: 'hours look' },
  { id: 'update', q: 'How do I update Pulse?', k: 'update updates updejt azurir nadograd upgrade newest najnov version verzij check latest optional required',
    a: '<p>Pulse checks when it starts. A required update installs on the loading screen. An optional one shows a bar, or go to <b>Settings, About, Check for updates</b>.</p><p>A version can be on this site before your launcher offers it. If an update fails, download the newest version here and install it over the old one.</p>', next: 'news notopen' },
  { id: 'news', q: 'What is new in Pulse?', k: 'new news nov novo novost whats changed changelog promene latest najnov last poslednj version verzij release update updates', a: '', next: 'update' },
  { id: 'block', q: 'How do I block a player?', k: 'block blokir blok unblock odblokir player igrac annoying dosad harass uznemirav spam ignore ignoris rude vredja mute person nekog someone somebody',
    a: '<p>Open the player’s profile and choose <b>Block</b>, or press Block above your chat in <b>Profile, Friends</b>. You stop being friends, and that player cannot message you, send you requests, comment on your profile or open it.</p><p>To undo it, open <b>Blocked</b> under your friends list and press Unblock. For rule breaking, use <b>Report</b> as well.</p>', next: 'friends privacy' },
  { id: 'deal', q: 'What is the deal of the day?', k: 'deal ponud day dan dnevn daily offer snizen popust discount sale points shop holiday praznic praznik bozicn novogodisnj new year season sezon until limited traju traje items itemi',
    a: '<p>Every day one item in the Points Shop costs 30% less. It is at the top of <b>Store, Points Shop</b>, with the time it has left.</p><p>Items in the <b>Holiday Shop</b> are sold only until the date on them. What you buy stays yours.</p>', next: 'shop points' },
  { id: 'privacy', q: 'What does Pulse store about me?', k: 'privacy privatn data podat podac store cuva collect skuplj gdpr track prat spy personal licn see vidi share sell',
    a: '<p>The server stores your username, your password in a form nobody can read back, your points, items, level and badges, what you add yourself, whether you are online and what you play, and an ID made from your PC. Your list of games and daily playtime stay on your PC.</p><p><a href="help.html#privacy">Read the full list</a></p>', next: 'private delete' },
  { id: 'private', q: 'Can I hide what I play?', k: 'hide sakri invisible nevidljiv private privat friends prijatel see vidi vide playing igram game status comments komentar',
    a: '<p>Yes. Right-click a game and choose <b>Manage, Mark as private</b>. Friends do not see when you play it. In <b>Edit Profile, Privacy Settings</b> you choose who can comment on your profile.</p>', next: 'privacy rightclick' },
  { id: 'ban', q: 'I was banned or want to report a player', k: 'ban bans banned banov bann unban warn upozoren report prijavi player igrac nsfw picture slik abuse uvred insult rules pravil appeal zalb',
    a: '<p><b>To report a player</b>, use the Report button on the profile, comment, picture or group.</p><p>Breaking the rules brings a warning first, then a Pulse Community ban: no posting, uploading or profile changes. Pulse also refuses pictures that look NSFW. If you think a ban is a mistake, write to the Pulse team on <a href="' + ISSUES + '">GitHub Issues</a> with your Pulse ID.</p>', next: 'report' },
  { id: 'piracy', q: 'Does Pulse have cracked games?', k: 'crack cracked krek krekov pirate pirat piratsk torrent steamunlocked steamrip repack fitgirl illegal ilegal',
    a: '<p>No. Pulse works with games you own and with games the Pulse team puts in the Pulse Store. We do not help with pirated copies.</p>', next: 'store stores' },
  { id: 'report', q: 'Report a problem or talk to a person', k: 'report prijavi bug bag problem help pomoc pomozi support podrsk contact kontakt human covek person osob talk pricam team tim owner issue github log logs email mejl suggestion predlog idea idej',
    a: '<p>Write to the Pulse team on <a href="' + ISSUES + '">GitHub Issues</a>. Tell us:</p><ul><li>your version (bottom right corner in Pulse),</li><li>what you did just before it happened,</li><li>the message you saw.</li></ul><p><b>Settings, About, Open logs</b> shows launcher.log, which helps us. The page is public, so never post your password or recovery code.</p>', next: 'notopen' },
];

const plain = s => s.toLowerCase().replace(/đ/g, 'dj').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[’']/g, '');
const SKIP = new Set('a an the i im my me is are it its do does did can could to of in on for and or with how you your u na je se mi me moj moja moje mogu li da i ili za sa od kako koji koja ga mu imam'.split(' '));
const words = s => plain(s).split(/[^a-z0-9.]+/).map(w => w.replace(/^\.+|\.+$/g, '')).filter(w => w && !SKIP.has(w));
/* One wrong, missing, extra or swapped letter */
function near(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, x = a.length, y = b.length;
  while (i < x && i < y && a[i] === b[i]) i++;
  while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
  return x - i <= 1 && y - i <= 1 || x - i === 2 && y - i === 2 && a[i] === b[i + 1] && a[i + 1] === b[i];
}
TOPICS.forEach(t => { t.stems = [...new Set(words(t.k))]; });
const MIN = .42, uses = {};       // MIN: below this it says it does not know
TOPICS.forEach(t => t.stems.forEach(s => { uses[s] = (uses[s] || 0) + 1; }));
const WEAK = new Set('what sta who ko where gde gdje pulse launcher not ne nece wont sat sati windows know need working radi game games igr igric'.split(' '));       // say little about the subject
/* How well a word fits the beginning of another: rare words count more, guesses and loose endings less */
function fit(w, s, guess) {
  const worth = WEAK.has(s) ? .25 : 1 / Math.sqrt(uses[s]);
  if (w === s) return worth;
  if (s.length >= 3 && w.startsWith(s) && w.length - s.length <= (s.length > 3 ? 5 : 2)) return worth * .9;
  return guess && Math.max(w.length, s.length) >= 6 && Math.min(w.length, s.length) >= 5 && (near(w, s) || near(w.slice(0, s.length), s)) ? worth * .6 : 0;
}
function search(text) {
  const asked = [...new Set(words(text))];
  const typo = new Set(asked.filter(w => !Object.keys(uses).some(s => fit(w, s))));       // only words nobody knows are read as typing mistakes
  return TOPICS.map(t => {
    const title = words(t.q);
    return { t, score: asked.reduce((sum, w) => sum + Math.max(0, ...t.stems.map(s => fit(w, s, typo.has(w)))) + (title.includes(w) ? .12 : 0), 0) };
  }).filter(r => r.score > 0).sort((a, b) => b.score - a.score);
}

async function newsAnswer(text) {
  const list = await allReleases, want = (/\b\d+\.\d+\.\d+\b/.exec(text) || [])[0];
  const r = want ? list.find(x => number(x) === want) : list[0];
  if (!r) return `<p>${want && list.length ? `I do not know a version ${esc(want)}.` : 'I could not load the list of versions.'} See the <a href="updates.html">updates page</a>.</p>`;
  return `<p><b>${esc(number(r))}</b>, released ${day(r.published_at)}${want ? '' : ', is the newest version'}.</p><div class="notes">${notes(r.body)}</div><p><a href="updates.html#${esc(r.tag_name)}">All updates</a></p>`;
}
const topic = id => TOPICS.find(t => t.id === id);
/* → { html, chips } */
async function reply(text) {
  const asked = words(text).join(' ');
  if (/^(hi|hey|hello|yo|cao|zdravo|pozdrav|ej|hej|dobar dan|dobro vece|selam)( pulse)?$/.test(asked)) return { html: '<p>Hi! What would you like to know about Pulse?</p>', chips: ['install', 'points', 'missing'] };
  if (/^(thanks?|thank you|thx|ty|hvala|fala|ok|okay|super|great|top)\b.{0,12}$/.test(plain(text).trim())) return { html: '<p>You are welcome. Ask me anything else about Pulse.</p>', chips: [] };
  if (/\b\d+\.\d+\.\d+\b/.test(text)) return { html: await newsAnswer(text), chips: ['update'] };
  const found = search(text), best = found[0];
  if (!best || best.score < MIN) {
    return { html: `<p>I do not have an answer to that, and I would rather not guess. Try it in a few other words, or ask the Pulse team on <a href="${ISSUES}">GitHub Issues</a>.</p>`,
      chips: found.length ? found.slice(0, 3).map(r => r.t.id) : ['what', 'notopen', 'report'] };
  }
  const also = found.slice(1, 3).filter(r => r.score > best.score * .6).map(r => r.t.id);
  return { html: best.t.id === 'news' ? await newsAnswer('') : best.t.a, title: best.t.q, chips: [...new Set([...also, ...best.t.next.split(' ')])].slice(0, 3) };
}

/* ---------- The window ---------- */
(() => {
  const box = document.createElement('div');
  box.className = 'ask';
  box.innerHTML = `<section class="ask-win" id="askWin" role="dialog" aria-labelledby="askTitle" hidden>
      <div class="ask-top"><div><h2 id="askTitle">Pulse Assistant</h2><p>Automatic answers. Your questions stay on this page.</p></div>
        <button type="button" class="ask-x" aria-label="Close the assistant"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M2 2l12 12M14 2 2 14" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button></div>
      <div class="ask-log" role="log" aria-live="polite" tabindex="0" aria-label="Conversation"></div>
      <form class="ask-form"><input type="text" maxlength="300" autocomplete="off" placeholder="Ask about Pulse" aria-label="Your question"><button type="submit">Ask</button></form>
    </section>
    <button type="button" class="ask-open" aria-expanded="false" aria-controls="askWin" aria-label="Pulse Assistant" title="Pulse Assistant"><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v12H10l-5 4v-4H4z"/><path d="M7 10.5h2.5l1.5-3 2 5 1.5-2H17" stroke-width="1.6" stroke-linecap="round"/></svg></button>`;
  document.body.append(box);
  const find = s => box.querySelector(s), win = find('.ask-win'), log = find('.ask-log'), input = find('input'), opener = find('.ask-open');

  function say(who, html, chips) {
    const m = document.createElement('div');
    m.className = 'ask-msg ' + who; m.innerHTML = html;
    log.querySelectorAll('.ask-chips').forEach(c => c.remove());
    log.append(m);
    if (chips && chips.length) {
      const row = document.createElement('div'); row.className = 'ask-chips';
      row.innerHTML = chips.map(id => `<button type="button" data-topic="${id}">${esc(topic(id).q)}</button>`).join('');
      log.append(row);
    }
    log.scrollTop = who === 'me' ? log.scrollHeight : m.offsetTop - 60;       // keeps the question in sight and starts at the top of the answer
  }
  async function ask(text, id) {
    say('me', `<p>${esc(text)}</p>`);
    const t = id && topic(id);
    const r = t ? { html: id === 'news' ? await newsAnswer('') : t.a, chips: t.next.split(' ') } : await reply(text);
    say('bot', (r.title ? `<h3>${esc(r.title)}</h3>` : '') + r.html, r.chips);
  }
  function show(open) {
    win.hidden = !open; opener.setAttribute('aria-expanded', open); box.classList.toggle('on', open);
    if (open && !log.children.length) say('bot', '<p>Hi! I can help with installing Pulse, your account, games, points, the Market and most problems. What do you need?</p>', ['install', 'notopen', 'forgot', 'points']);
    if (open) input.focus(); else opener.focus();
  }
  opener.addEventListener('click', () => show(win.hidden));
  find('.ask-x').addEventListener('click', () => show(false));
  box.addEventListener('keydown', e => { if (e.key === 'Escape' && !win.hidden) show(false); });
  find('form').addEventListener('submit', e => { e.preventDefault(); const text = input.value.trim(); if (text) { input.value = ''; ask(text); } });
  log.addEventListener('click', e => { const b = e.target.closest('[data-topic]'); if (b) { ask(b.textContent, b.dataset.topic); input.focus(); } });
  document.querySelectorAll('[data-ask]').forEach(b => b.addEventListener('click', () => show(true)));
})();
