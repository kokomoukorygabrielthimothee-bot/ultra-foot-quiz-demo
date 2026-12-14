/* Ultra Foot Quiz — pages légales (politique de confidentialité, conditions d'utilisation).
   Modifie AUTHOR / UPDATED ici : ils sont repris dans le pied de page et dans les deux pages. */
window.LEGAL = (function () {
  const AUTHOR = 'Gabriel Kokomoukory';
  const UPDATED = { fr: '14 décembre 2026', en: 'December 14, 2026' };

  const fr = {
    footer_by: `Un projet de ${AUTHOR}`,
    privacy_link: 'Politique de confidentialité',
    terms_link: 'Conditions d\'utilisation',
    updated: `Dernière mise à jour : ${UPDATED.fr}`,
    privacy_title: 'CONFIDENTIALITÉ',
    privacy_sub: 'Politique de confidentialité',
    privacy: `
      <h2>1. Qui édite Ultra Foot Quiz ?</h2>
      <p>Ultra Foot Quiz est un projet personnel conçu, développé et édité par <b>${AUTHOR}</b>, qui est responsable du traitement des données décrites ci-dessous.</p>

      <h2>2. Les données que nous collectons</h2>
      <p><b>Si tu joues sans compte</b>, aucune donnée personnelle n'est enregistrée : tes parties en invité ne sont pas sauvegardées sur le serveur.</p>
      <p><b>Si tu crées un compte</b>, nous enregistrons :</p>
      <ul>
        <li>ton <b>pseudo</b>, ton <b>avatar</b>, ta <b>couleur</b>, ton <b>pays</b> (facultatif) et ta <b>langue</b> ;</li>
        <li>ton <b>mot de passe</b>, uniquement sous forme hachée et salée (PBKDF2) : personne, pas même l'éditeur, ne peut le lire ;</li>
        <li>tes <b>résultats de jeu</b> : quiz joués, réponses (justes ou fausses), temps de réponse, points, séries et succès débloqués, avec leur date ;</li>
        <li>un <b>jeton de session</b> qui te garde connecté, valable 60 jours.</li>
      </ul>
      <p>Tes <b>préférences</b> (langue, thème, son, volume) et ton jeton de session sont aussi gardés dans le stockage local de ton navigateur. Nous n'utilisons pas de cookies publicitaires ni de cookies de mesure d'audience.</p>

      <h2>3. Pourquoi ces données ?</h2>
      <p>Uniquement pour faire fonctionner le service que tu demandes : ton compte, le calcul des points, les classements, les séries et les succès. Elles ne sont ni vendues, ni louées, ni utilisées à des fins publicitaires.</p>

      <h2>4. Ce qui est visible par les autres joueurs</h2>
      <p>Dans les classements apparaissent ton <b>pseudo</b>, ton <b>avatar</b>, ta <b>couleur</b>, ton <b>pays</b> et tes <b>points</b>. Choisis donc un pseudo qui ne révèle pas ton identité si tu préfères rester discret.</p>

      <h2>5. Services tiers</h2>
      <p>Les polices de caractères sont chargées depuis <b>Google Fonts</b> : à cette occasion, ton navigateur transmet ton adresse IP aux serveurs de Google. Aucun autre service tiers (publicité, statistiques, réseaux sociaux) n'est utilisé.</p>

      <h2>6. Durée de conservation</h2>
      <p>Tes données sont conservées tant que ton compte existe. Quand tu supprimes ton compte, ton profil, tes scores, tes réponses, tes succès et tes sessions sont <b>effacés définitivement</b>.</p>

      <h2>7. Tes droits</h2>
      <p>Tu peux à tout moment accéder à tes données et les modifier depuis <b>Paramètres</b> (pseudo, avatar, pays, langue, mot de passe), et supprimer ton compte via <b>Paramètres › Supprimer mon compte</b>. Pour toute autre demande (accès, rectification, opposition), contacte l'éditeur, ${AUTHOR}.</p>

      <h2>8. Sécurité</h2>
      <p>Les mots de passe ne sont jamais stockés en clair et les jetons de session sont générés aléatoirement. Aucun système n'étant infaillible, utilise un mot de passe que tu n'emploies pas ailleurs.</p>

      <h2>9. Modifications</h2>
      <p>Cette politique peut évoluer avec le site. La date de dernière mise à jour figure en haut de la page.</p>`,

    terms_title: 'CONDITIONS',
    terms_sub: 'Conditions d\'utilisation',
    terms: `
      <h2>1. Objet</h2>
      <p>Les présentes conditions encadrent l'utilisation d'Ultra Foot Quiz, un quiz de culture football conçu, développé et édité par <b>${AUTHOR}</b>. En utilisant le site, tu acceptes ces conditions.</p>

      <h2>2. Accès au service</h2>
      <p>Le site est gratuit. Tu peux jouer en invité ; un compte est nécessaire pour enregistrer tes points, apparaître dans les classements et débloquer des succès.</p>

      <h2>3. Ton compte</h2>
      <ul>
        <li>Tu es responsable de ton mot de passe et de l'activité de ton compte.</li>
        <li>Ton pseudo ne doit pas être injurieux, discriminatoire, trompeur ni usurper l'identité d'une autre personne.</li>
        <li>L'éditeur peut renommer, suspendre ou supprimer un compte qui ne respecte pas ces règles.</li>
      </ul>

      <h2>4. Fair-play</h2>
      <p>Il est interdit de tricher : utiliser des scripts ou robots pour répondre, exploiter une faille, multiplier les comptes pour gonfler un classement ou perturber le fonctionnement du site. Les scores obtenus de cette façon peuvent être retirés sans préavis.</p>

      <h2>5. Contenu du quiz</h2>
      <p>Les questions et leurs explications sont rédigées avec soin, mais une erreur reste possible. Le contenu est proposé à titre de divertissement et sans garantie d'exactitude.</p>

      <h2>6. Propriété intellectuelle</h2>
      <p>Le nom Ultra Foot Quiz, le logo, les illustrations, les textes des questions et le code du site appartiennent à <b>${AUTHOR}</b>. Toute reproduction sans autorisation est interdite.</p>
      <p>Les noms de clubs, de compétitions et de joueurs cités appartiennent à leurs propriétaires respectifs. Ultra Foot Quiz est un projet indépendant, sans lien avec un club, une ligue ou une fédération.</p>

      <h2>7. Disponibilité et responsabilité</h2>
      <p>Le site est fourni « en l'état ». L'éditeur fait de son mieux pour qu'il reste accessible, mais ne garantit pas un fonctionnement sans interruption ni la conservation des scores en cas d'incident technique.</p>

      <h2>8. Suppression du compte</h2>
      <p>Tu peux supprimer ton compte à tout moment depuis <b>Paramètres</b>. Les données associées sont alors effacées, comme décrit dans la politique de confidentialité.</p>

      <h2>9. Modifications</h2>
      <p>Ces conditions peuvent être mises à jour. La date de dernière mise à jour figure en haut de la page ; continuer à utiliser le site vaut acceptation de la nouvelle version.</p>`,
  };

  const en = {
    footer_by: `A project by ${AUTHOR}`,
    privacy_link: 'Privacy policy',
    terms_link: 'Terms of service',
    updated: `Last updated: ${UPDATED.en}`,
    privacy_title: 'PRIVACY',
    privacy_sub: 'Privacy policy',
    privacy: `
      <h2>1. Who runs Ultra Foot Quiz?</h2>
      <p>Ultra Foot Quiz is a personal project designed, built and published by <b>${AUTHOR}</b>, who is responsible for the data described below.</p>
      <h2>2. Data we collect</h2>
      <p><b>If you play without an account</b>, no personal data is stored: guest games are not saved on the server.</p>
      <p><b>If you create an account</b>, we store:</p>
      <ul>
        <li>your <b>username</b>, <b>avatar</b>, <b>colour</b>, <b>country</b> (optional) and <b>language</b>;</li>
        <li>your <b>password</b>, only as a salted hash (PBKDF2): nobody, not even the publisher, can read it;</li>
        <li>your <b>game results</b>: quizzes played, answers (right or wrong), response times, points, streaks and unlocked achievements, with dates;</li>
        <li>a <b>session token</b> that keeps you logged in, valid for 60 days.</li>
      </ul>
      <p>Your <b>preferences</b> (language, theme, sound, volume) and session token are also kept in your browser's local storage. We use no advertising or analytics cookies.</p>
      <h2>3. Why?</h2>
      <p>Only to run the service you ask for: your account, points, leaderboards, streaks and achievements. Your data is never sold, rented or used for advertising.</p>
      <h2>4. What other players can see</h2>
      <p>Leaderboards show your <b>username</b>, <b>avatar</b>, <b>colour</b>, <b>country</b> and <b>points</b>.</p>
      <h2>5. Third-party services</h2>
      <p>Fonts are loaded from <b>Google Fonts</b>, so your browser sends your IP address to Google's servers. No other third-party service (ads, analytics, social networks) is used.</p>
      <h2>6. Retention</h2>
      <p>Data is kept while your account exists. Deleting your account <b>permanently erases</b> your profile, scores, answers, achievements and sessions.</p>
      <h2>7. Your rights</h2>
      <p>You can view and edit your data in <b>Settings</b> and delete your account via <b>Settings › Delete my account</b>. For any other request, contact the publisher, ${AUTHOR}.</p>
      <h2>8. Security</h2>
      <p>Passwords are never stored in plain text and session tokens are random. Please use a password you don't use elsewhere.</p>
      <h2>9. Changes</h2>
      <p>This policy may change with the site. The last update date is shown at the top of the page.</p>`,
    terms_title: 'TERMS',
    terms_sub: 'Terms of service',
    terms: `
      <h2>1. Purpose</h2>
      <p>These terms govern the use of Ultra Foot Quiz, a football knowledge quiz designed, built and published by <b>${AUTHOR}</b>. By using the site you accept them.</p>
      <h2>2. Access</h2>
      <p>The site is free. You can play as a guest; an account is needed to save points, appear on leaderboards and unlock achievements.</p>
      <h2>3. Your account</h2>
      <ul><li>You are responsible for your password and your account's activity.</li><li>Usernames must not be abusive, discriminatory, misleading or impersonate someone else.</li><li>The publisher may rename, suspend or delete accounts that break these rules.</li></ul>
      <h2>4. Fair play</h2>
      <p>No cheating: no scripts or bots, no exploiting bugs, no multiple accounts to boost a leaderboard, no disrupting the site. Scores obtained this way may be removed without notice.</p>
      <h2>5. Quiz content</h2>
      <p>Questions are written carefully, but mistakes can happen. Content is provided for entertainment, without any guarantee of accuracy.</p>
      <h2>6. Intellectual property</h2>
      <p>The Ultra Foot Quiz name, logo, illustrations, question texts and code belong to <b>${AUTHOR}</b>. Club, competition and player names belong to their respective owners. Ultra Foot Quiz is an independent project, not affiliated with any club, league or federation.</p>
      <h2>7. Availability and liability</h2>
      <p>The site is provided "as is", with no guarantee of uninterrupted service or of score preservation after a technical incident.</p>
      <h2>8. Deleting your account</h2>
      <p>You can delete your account at any time in <b>Settings</b>; associated data is then erased as described in the privacy policy.</p>
      <h2>9. Changes</h2>
      <p>These terms may be updated; continuing to use the site means you accept the new version.</p>`,
  };
  return { AUTHOR, fr, en };
})();
