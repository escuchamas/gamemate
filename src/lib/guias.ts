// Guías de /guias: contenido propio y útil para quien llega desde Google o desde
// un asistente de IA. Cada guía responde a una búsqueda concreta y enlaza a la
// página del juego que le corresponde. Al cambiar el contenido, actualiza `updated`.

export type GuideBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "list"; items: string[] }
  | { type: "steps"; items: string[] };

export type Guide = {
  slug: string;
  /** <title> (≤60 caracteres con " | GameMate") */
  title: string;
  h1: string;
  description: string;
  /** Juego al que remite la guía */
  game?: { name: string; href: string; cta: string };
  updated: string; // AAAA-MM-DD
  readMinutes: number;
  body: GuideBlock[];
  faq: { q: string; a: string }[];
};

export const GUIAS: Guide[] = [
  {
    slug: "niveles-experiencia-y-reputacion",
    title: "Niveles, experiencia y reputación en GameMate",
    h1: "Cómo funcionan los niveles, la experiencia y la reputación",
    description:
      "Qué te da experiencia en GameMate, cómo se sube de nivel, cómo se calcula la reputación y qué hacemos para que sea justa: sin trampas, sin trolls y sin agobiar a nadie.",
    updated: "2026-12-24",
    readMinutes: 4,
    body: [
      { type: "p", text: "En GameMate el nivel no mide cuánto juegas tú solo, sino cuántas veces has jugado bien con otra gente. La idea es sencilla: si alguien tiene nivel alto, es que ha completado muchas parties y la gente ha querido repetir con él." },
      { type: "h2", text: "Cuándo ganas experiencia" },
      { type: "list", items: [
        "Party completada (+50 XP): el líder cierra la party y cada uno confirma que jugasteis de verdad. La experiencia llega cuando confirma al menos la mitad del grupo, y solo a quien confirma (tienes 7 días). Tiene que haber al menos dos personas y haber estado dentro al menos 15 minutos.",
        "Anfitrión de una party llena (+30 XP extra): si la creaste, se llenó y la completasteis.",
        "Sesión de evento (+50 XP y +40 XP extra): en las parties semanales y los eventos oficiales, como la de los jueves, la experiencia llega cuando el organizador confirma que estuviste en la sala ese día. Apuntarse no basta: hay que venir.",
        "Buenas valoraciones (+5 XP por estrella): las valoraciones de 3 estrellas o más suman. Las malas no suman, pero tampoco restan experiencia.",
        "Logros y badges: primera party, buen anfitrión, compañero de 5 estrellas, fundador… cada uno suma un extra.",
      ] },
      { type: "h2", text: "Los niveles" },
      { type: "p", text: "Cada nivel pide un poco más de experiencia que el anterior. Por el camino pasas por cinco rangos: Novato, Aventurero, Veterano, Élite y Leyenda. Tu nivel aparece junto a tu nombre en las parties y en tu perfil, para que los demás sepan con quién van a jugar." },
      { type: "h2", text: "Valorar es opcional" },
      { type: "p", text: "Cuando una party termina, puedes valorar a tus compañeros desde tu historial. Solo si te apetece: no te vamos a perseguir para que lo hagas. Si lo haces, ayudas a que otros encuentren buena gente y a que quien juega bien reciba su reconocimiento." },
      { type: "h2", text: "Cómo nos aseguramos de que sea justo" },
      { type: "list", items: [
        "Solo puedes valorar a alguien con quien has jugado una party que tú has confirmado. Nadie puede hundir tu reputación desde fuera.",
        "La reputación tiene colchón: todo el mundo empieza con el beneficio de la duda, y una sola mala valoración no te hunde. Con muchas valoraciones, manda la media real.",
        "Abrir y cerrar parties no da nada: hace falta jugar con alguien, un tiempo mínimo, que la mitad del grupo lo confirme y, como mucho, cuenta una party al día.",
        "Si el equipo de moderación tiene que cerrar una party por incumplir las normas, esa party no da experiencia.",
        "Cada acción de moderación queda registrada con su motivo y la revisa el responsable de GameMate. Si te sancionan, siempre puedes dar tu versión: te llega un correo con un enlace para contarla y una persona la revisa.",
      ] },
      { type: "h2", text: "Lo que de verdad importa" },
      { type: "p", text: "Los niveles son una excusa para lo que buscamos: que encuentres gente con la que te apetezca seguir jugando. Si alguien te ha caído bien en una party, agrégalo como amigo desde tu historial y quedad para la siguiente." },
    ],
    faq: [
      { q: "¿Cómo gano experiencia en GameMate?", a: "Sobre todo completando parties: cuando el líder la cierra y confirma al menos la mitad del grupo, quienes confirmaron reciben 50 XP (una party al día como mucho). En los eventos semanales, la experiencia llega cuando el organizador confirma que estuviste. También suman ser anfitrión de una party llena, recibir buenas valoraciones y desbloquear logros." },
      { q: "¿Una mala valoración me baja de nivel?", a: "No. Las valoraciones malas no restan experiencia. Afectan a tu reputación, pero con colchón: una sola no te hunde y solo puede valorarte gente que ha completado una party contigo." },
      { q: "¿Estoy obligado a valorar a mis compañeros?", a: "No, es opcional. Puedes hacerlo desde tu historial de parties si te apetece." },
      { q: "¿Qué pasa si me banean por error?", a: "Te llega un correo con el motivo y un enlace para dar tu versión. Una persona del equipo lo revisa y, si fue un error, se levanta la suspensión y te avisamos por correo." },
    ],
  },
  {
    slug: "como-encontrar-gente-para-jugar-online",
    title: "Cómo encontrar gente para jugar online (sin tóxicos)",
    h1: "Cómo encontrar gente para jugar online sin acabar con tóxicos",
    description:
      "Dónde buscar compañeros para jugar online, cómo escribir un anuncio que funcione, cómo probar a alguien antes de jugar en serio y qué señales evitar.",
    updated: "2026-12-23",
    readMinutes: 6,
    body: [
      { type: "p", text: "Encontrar gente con la que jugar no es difícil: lo difícil es encontrar gente con la que te apetezca seguir jugando dentro de un mes. Casi todos los grupos que se rompen lo hacen por lo mismo: distinto nivel, distinto horario o normas que nadie habló al principio. Esta guía va de evitar eso." },
      { type: "h2", text: "Dónde buscar compañeros de juego" },
      { type: "list", items: [
        "Servidores de Discord del juego: mucha gente, pero los anuncios se pierden en minutos y no sabes nada de quien te contesta.",
        "Reddit y foros (subreddits del juego en español, Mediavida, Steam): útiles para grupos a largo plazo, aunque las respuestas tardan.",
        "Amigos de partidas: si alguien te ha caído bien en una partida aleatoria, agrégalo. Es la forma más antigua y sigue funcionando.",
        "Webs para buscar grupo (LFG) como GameMate: cada party dice juego, nivel, horario y normas antes de entrar, y los jugadores tienen valoraciones de partidas anteriores.",
      ] },
      { type: "h2", text: "Cómo escribir un anuncio que funcione" },
      { type: "p", text: "Un «busco gente para jugar» no lo contesta nadie, o lo contesta cualquiera. Un buen anuncio filtra solo:" },
      { type: "list", items: [
        "Juego, modo y plataforma (por ejemplo: LoL, ranked duo, EUW; o Minecraft Java 1.21 survival).",
        "Tu nivel real, sin inflarlo: rango, horas de juego o experiencia.",
        "Horario: días y horas a los que sueles conectarte, en hora peninsular.",
        "Qué buscas: subir rango, pasarlo bien, roleplay, terminar un modpack…",
        "Si usas micro y en qué idioma.",
      ] },
      { type: "h2", text: "Prueba antes de comprometerte" },
      { type: "steps", items: [
        "Juega una sesión corta primero: un par de partidas o una hora de mundo. Sin compromiso.",
        "Fíjate en cómo reacciona cuando las cosas van mal. Eso dice más que diez victorias.",
        "Si encaja, acordad el siguiente día antes de despediros. Los grupos que no ponen fecha se diluyen.",
        "Valorad la partida. En GameMate esa valoración queda en el perfil y ayuda a los siguientes.",
      ] },
      { type: "h2", text: "Señales de alarma" },
      { type: "list", items: [
        "Te pide tu cuenta, tu contraseña o «que le pases el código» que te ha llegado: nunca. Activa la verificación en dos pasos.",
        "Enlaces para conseguir skins, monedas o premios gratis: casi siempre son robos de cuenta.",
        "Insiste en pasar a hablar por privado fuera de la plataforma muy rápido, sobre todo si eres menor de edad.",
        "Culpa a todo el mundo de cada derrota desde la primera partida. No va a mejorar.",
      ] },
      { type: "h2", text: "Cómo hacer que el grupo dure" },
      { type: "p", text: "Dejad escritas cuatro normas al principio (horario, qué pasa si alguien no puede venir, cómo se reparten las cosas, qué está prohibido) y revisadlas cuando algo chirríe. Parece exagerado para un juego, pero es exactamente lo que separa a los grupos que duran de los que mueren a las dos semanas." },
    ],
    faq: [
      { q: "¿Dónde puedo encontrar gente para jugar online en español?", a: "En los Discord y subreddits del juego en español, en foros como Mediavida o los grupos de Steam, y en webs para buscar grupo como GameMate, donde cada party indica juego, nivel, horario y normas antes de unirte." },
      { q: "¿Cómo evito a los jugadores tóxicos?", a: "Juega primero una sesión corta, fíjate en cómo reacciona cuando se pierde y consulta su reputación si la plataforma la tiene. En GameMate cada jugador tiene valoraciones de partidas anteriores." },
      { q: "¿Es seguro jugar con desconocidos?", a: "Sí, con sentido común: no compartas nunca tu cuenta ni códigos de verificación, no abras enlaces de premios gratis y no des datos personales. Activa la verificación en dos pasos en tus cuentas." },
    ],
  },
  {
    slug: "como-jugar-project-zomboid-con-amigos",
    title: "Cómo jugar Project Zomboid con amigos: guía en español",
    h1: "Cómo jugar Project Zomboid con amigos",
    description:
      "Las tres formas de jugar Project Zomboid en multijugador (host, servidor dedicado o alquilado), qué hay que acordar antes y cómo evitar los problemas típicos con mods y versiones.",
    game: { name: "Project Zomboid", href: "/project-zomboid", cta: "Buscar gente para jugar Project Zomboid" },
    updated: "2026-12-23",
    readMinutes: 7,
    body: [
      { type: "p", text: "Project Zomboid es mucho mejor acompañado: alguien vigila mientras otro saquea, os repartís las habilidades y las muertes duelen el doble. Para jugar con amigos hay tres opciones, y elegir bien al principio os ahorra perder el mundo a mitad de partida." },
      { type: "h2", text: "Opción 1: que uno de vosotros haga de anfitrión" },
      { type: "p", text: "Desde el menú principal, la opción de alojar (Host) crea un servidor en el ordenador de quien lo lanza y los demás entran desde su lista de amigos de Steam. Es lo más rápido para empezar, pero tiene dos límites: solo se puede jugar cuando el anfitrión está conectado, y su ordenador carga con todo el mundo, así que con muchos jugadores o muchos mods puede ir a tirones." },
      { type: "h2", text: "Opción 2: servidor dedicado propio" },
      { type: "p", text: "En la biblioteca de Steam, en Herramientas, está «Project Zomboid Dedicated Server». Se instala en un ordenador que pueda quedarse encendido y permite que el mundo exista aunque no esté nadie. Por defecto usa los puertos UDP 16261 y 16262, que hay que abrir en el router si os conectáis desde fuera de casa. Es gratis, pero alguien tiene que mantenerlo y hacer copias de seguridad." },
      { type: "h2", text: "Opción 3: alquilar un servidor" },
      { type: "p", text: "Varias empresas de hosting ofrecen servidores de Zomboid listos, con panel para instalar mods y copias automáticas. Cuesta dinero cada mes, pero es la opción más cómoda para grupos grandes o servidores de roleplay que quieren estar siempre abiertos. Si buscas uno ya montado, mira los servidores en español del tablón de GameMate." },
      { type: "h2", text: "Antes de empezar: misma versión y mismos mods" },
      { type: "list", items: [
        "Todos tenéis que estar en la misma rama del juego. Si unos juegan la versión estable y otros una beta, no podréis entrar al mismo servidor. La rama se cambia en Steam, en Propiedades del juego > Betas.",
        "Los mods se suscriben desde el Steam Workshop y el servidor debe tenerlos configurados con los mismos identificadores. Si a alguien le falla la conexión, lo primero es comprobar la lista de mods.",
        "Haced una copia de la partida antes de añadir o quitar mods a mitad de mundo: es la forma más habitual de romperlo.",
      ] },
      { type: "h2", text: "Qué acordar con el grupo" },
      { type: "list", items: [
        "Ajustes del sandbox: población de zombis, velocidad, cuándo se corta el agua y la luz, si hay infección por heridas.",
        "Si hay PvP o no, y si se puede saquear la base de otro.",
        "Qué pasa cuando alguien muere: ¿vuelve a empezar desde cero o recupera algo?",
        "Horario: el tiempo pasa en el servidor aunque tú no estés, y volver al día 40 sin haber jugado desde el día 3 no mola.",
      ] },
      { type: "p", text: "Si no tienes con quién jugar, en GameMate hay parties de Project Zomboid filtradas por nivel y estilo (cooperativo, hardcore, roleplay), con sus normas escritas antes de entrar." },
    ],
    faq: [
      { q: "¿Cómo se juega Project Zomboid con amigos?", a: "Uno de vosotros puede alojar la partida desde el menú (Host) y los demás entran desde Steam, o podéis usar un servidor dedicado propio o alquilado para que el mundo siga abierto aunque el anfitrión no esté." },
      { q: "¿Qué puertos usa el servidor de Project Zomboid?", a: "Por defecto los puertos UDP 16261 y 16262. Hay que abrirlos en el router si los jugadores se conectan desde fuera de la red de casa." },
      { q: "¿Por qué no puedo entrar al servidor de mi amigo?", a: "Lo más habitual es que no estéis en la misma rama o versión del juego, o que la lista de mods del servidor no coincida con la tuya. Comprobad ambas cosas antes que nada." },
    ],
  },
  {
    slug: "como-crear-servidor-minecraft-para-jugar-con-amigos",
    title: "Cómo jugar Minecraft con amigos: Realms, LAN o servidor",
    h1: "Cómo jugar Minecraft con amigos: todas las opciones",
    description:
      "Realms, LAN, abrir tu mundo, servidor propio o alquilado: qué opción elegir para jugar Minecraft con amigos en Java o Bedrock y qué acordar antes de empezar.",
    game: { name: "Minecraft", href: "/minecraft", cta: "Buscar gente para jugar Minecraft" },
    updated: "2026-12-23",
    readMinutes: 7,
    body: [
      { type: "p", text: "Antes de elegir cómo, hay una pregunta que lo decide casi todo: ¿jugáis todos en Java (PC) o hay alguien en Bedrock (consola, móvil, Windows)? Las dos ediciones no se conectan entre sí sin un servidor preparado para ello." },
      { type: "h2", text: "Abrir tu mundo en LAN" },
      { type: "p", text: "En Java, desde el menú de pausa puedes abrir tu mundo individual a la red local. Solo sirve si estáis conectados al mismo router, y el mundo desaparece cuando tú sales. Perfecto para jugar con alguien en casa; poco más." },
      { type: "h2", text: "Realms: lo más cómodo, de pago" },
      { type: "p", text: "Realms es el servicio oficial de Mojang: un mundo siempre encendido que se gestiona desde el propio juego y al que se invita a los amigos. Es una suscripción mensual que paga quien lo crea. No admite mods en Java, así que si queréis jugar con modpacks no os sirve." },
      { type: "h2", text: "Servidor propio" },
      { type: "list", items: [
        "Java: se descarga el servidor oficial desde la web de Minecraft y se ejecuta en un ordenador que pueda quedarse encendido. Por defecto usa el puerto TCP 25565, que hay que abrir en el router.",
        "Para mods o plugins se usan servidores como Fabric, Forge, NeoForge o Paper, según lo que queráis instalar.",
        "Bedrock tiene su propio servidor dedicado (Bedrock Dedicated Server), con el puerto UDP 19132 por defecto.",
        "Es gratis, pero alguien tiene que mantenerlo, actualizarlo y hacer copias de seguridad.",
      ] },
      { type: "h2", text: "Servidor alquilado" },
      { type: "p", text: "Hay hostings gratuitos con limitaciones (el servidor se apaga cuando no hay nadie, colas de espera) y de pago con panel para instalar modpacks en un clic. Si buscáis comunidad en lugar de un mundo privado, en el tablón de GameMate hay servidores de Minecraft en español a los que unirse." },
      { type: "h2", text: "Lo que conviene acordar el primer día" },
      { type: "list", items: [
        "Versión exacta del juego y de los mods: todos igual, o no entra nadie.",
        "Cofres compartidos o de cada uno, y si se puede tocar la base de otro.",
        "Si hay PvP y qué pasa con las granjas que ralentizan el servidor.",
        "Quién hace las copias de seguridad, y cada cuánto.",
      ] },
    ],
    faq: [
      { q: "¿Cómo juego Minecraft con amigos gratis?", a: "Abriendo tu mundo en LAN si estáis en la misma red, montando un servidor propio con el servidor oficial (Java, puerto 25565) o usando un hosting gratuito con limitaciones." },
      { q: "¿Pueden jugar juntos Minecraft Java y Bedrock?", a: "No directamente. Hace falta un servidor de Java preparado para aceptar jugadores de Bedrock mediante un complemento específico." },
      { q: "¿Realms admite mods?", a: "Realms de Java no admite mods. Para jugar con modpacks necesitáis un servidor propio o alquilado." },
    ],
  },
];

export const guideBySlug = (slug: string) => GUIAS.find((g) => g.slug === slug);
