const https = require('https');
const zlib = require('zlib');
const crypto = require('crypto');

const API_HOST = 'api.dumpsterfire.uk'; // Your API domain

// Shared with the API (CHAOS_PILE_SECRET there too). Set it as an
// environment variable on this Lambda, never in this file. With it, each
// Alexa account gets its own pile and fingers; without it, every request
// falls back to the API's IP-based pile, which is one shared pile for
// every Alexa user since they all arrive from AWS.
const PILE_SECRET = process.env.CHAOS_PILE_SECRET || '';

// The API only ever sees a hash of the Alexa userId, never the ID itself.
function pileIdFor(event) {
  const userId = (event.context && event.context.System && event.context.System.user && event.context.System.user.userId)
    || (event.session && event.session.user && event.session.user.userId)
    || '';
  return userId ? 'alexa:' + crypto.createHash('sha256').update(userId).digest('hex') : '';
}

const endpointMap = {
  'rocks': '/kick/rocks',
  'rock': '/kick/rocks',
  'kick rocks': '/kick/rocks',
  'rocks tiers': '/kick/rocks/tiers',
  'rock tiers': '/kick/rocks/tiers',
  'rocks scale': '/kick/rocks/tiers',
  'munitions': '/kick/munitions',
  'munition': '/kick/munitions',
  'lost munition': '/kick/munitions',
  'munitions tiers': '/kick/munitions/tiers',
  'munitions scale': '/kick/munitions/tiers',
  'munition tiers': '/kick/munitions/tiers',
  'dirt': '/pound/dirt',
  'pound dirt': '/pound/dirt',
  'dirt status': '/pound/dirt/status',
  'pile status': '/pound/dirt/status',
  'my pile': '/pound/dirt/status',
  'dirt tiers': '/pound/dirt/tiers',
  'dirt scale': '/pound/dirt/tiers',
  'pile tiers': '/pound/dirt/tiers',
  'dirt leaderboard': '/pound/dirt/leaderboard',
  'leaderboard': '/pound/dirt/leaderboard',
  'top piles': '/pound/dirt/leaderboard',
  'excuses teams': '/excuses/teams',
  'team excuse': '/excuses/teams',
  'dont join call': '/excuses/teams',
  'excuses social': '/excuses/social',
  'social excuse': '/excuses/social',
  'dont attend': '/excuses/social',
  'excuses oops': '/excuses/oops',
  'oops excuse': '/excuses/oops',
  'went wrong': '/excuses/oops',
  'excuses ring-ring': '/excuses/ring-ring',
  'ring ring': '/excuses/ring-ring',
  'didnt pick up': '/excuses/ring-ring',
  'phone excuse': '/excuses/ring-ring',
  'excuses late': '/excuses/late',
  'late excuse': '/excuses/late',
  'why am i late': '/excuses/late',
  'excuses alibis': '/excuses/alibis',
  'alibi': '/excuses/alibis',
  'wasnt there': '/excuses/alibis',
  'excuses inlaws': '/excuses/inlaws',
  'inlaws': '/excuses/inlaws',
  'in laws': '/excuses/inlaws',
  'inlaws excuse': '/excuses/inlaws',
  'in laws excuse': '/excuses/inlaws',
  'gentle correction': '/ministry/gentle-correction',
  'ministry correction': '/ministry/gentle-correction',
  'mandatory pet adoption': '/ministry/mandatory-pet-adoption',
  'pet adoption': '/ministry/mandatory-pet-adoption',
  'mandatory pet': '/ministry/mandatory-pet-adoption',
  'finger in cage': '/cage/finger',
  'finger cage': '/cage/finger',
  'cage finger': '/cage/finger',
  'fictional finger': '/cage/fictional/finger',
  'fictional creature': '/cage/fictional/finger',
  'fictional finger cage': '/cage/fictional/finger',
  'haunted finger': '/cage/finger/haunted',
  'haunted cage': '/cage/finger/haunted',
  'haunted finger cage': '/cage/finger/haunted',
  'ghost cage': '/cage/finger/haunted',
  'finger status': '/cage/finger/left',
  'fingers left': '/cage/finger/left',
  'toes left': '/cage/finger/left',
  'finger reset': '/cage/finger/reset',
  'reset fingers': '/cage/finger/reset',
  'reset toes': '/cage/finger/reset',
  '8ball': '/unhinged/8ball',
  'eight ball': '/unhinged/8ball',
  'magic eight ball': '/unhinged/8ball',
  'shake the ball': '/unhinged/8ball',
  'optimism': '/unhinged/optimism',
  'positive': '/unhinged/optimism',
  'give me optimism': '/unhinged/optimism',
  'pessimism': '/unhinged/pessimism',
  'negative': '/unhinged/pessimism',
  'give me pessimism': '/unhinged/pessimism',
  'advice': '/unhinged/advice',
  'give advice': '/unhinged/advice',
  'unhinged advice': '/unhinged/advice',
  'non-committal': '/unhinged/non-committal',
  'non committal': '/unhinged/non-committal',
  'maybe': '/unhinged/non-committal',
  'optimistic doom': '/unhinged/optimistic-dooom',
  'doom but positive': '/unhinged/optimistic-dooom',
  'turn it upside down': '/unhinged/turn-it-upside-down',
  'flip': '/unhinged/turn-it-upside-down',
  'flip item': '/unhinged/turn-it-upside-down',
  'upside down': '/unhinged/turn-it-upside-down',
  'solid suddenly liquid': '/unhinged/solid-suddenly-liquid',
  'liquid': '/unhinged/solid-suddenly-liquid',
  'solid liquid': '/unhinged/solid-suddenly-liquid',
  'solid suddenly gelatinous': '/unhinged/solid-suddenly-gelatinous',
  'jelly': '/unhinged/solid-suddenly-gelatinous',
  'gelatinous': '/unhinged/solid-suddenly-gelatinous',
  'solid jelly': '/unhinged/solid-suddenly-gelatinous',
  'make solid jelly': '/unhinged/solid-suddenly-gelatinous',
  'choose your duck': '/unhinged/choose-your-duck',
  'duck': '/unhinged/choose-your-duck',
  'bath duck': '/unhinged/choose-your-duck',
  'choose duck': '/unhinged/choose-your-duck',
  'gravity resigned': '/unhinged/gravity-resigned',
  'gravity has quit': '/unhinged/gravity-resigned',
  'gravity': '/unhinged/gravity-resigned',
  'zero gravity': '/unhinged/gravity-resigned',
  'vengeful weather': '/unhinged/vengeful-weather',
  'weather': '/unhinged/vengeful-weather',
  'the weather': '/unhinged/vengeful-weather',
  'forecast': '/unhinged/vengeful-weather',
  'wrongfall': '/unhinged/wrongfall',
  'wrong fall': '/unhinged/wrongfall',
  'it rains the wrong thing': '/unhinged/wrongfall',
  'rain the wrong thing': '/unhinged/wrongfall',
  'poke': '/unhinged/poke',
  'poke someone': '/unhinged/poke',
  'poke them': '/unhinged/poke',
  'give someone a poke': '/unhinged/poke',
  'storage buddies': '/unhinged/storage-buddies',
  'storage buddy': '/unhinged/storage-buddies',
  'furniture': '/unhinged/storage-buddies',
  'follow me furniture': '/unhinged/storage-buddies',
  'fate arrived': '/unhinged/fate-arrived',
  'fate has arrived': '/unhinged/fate-arrived',
  'fate': '/unhinged/fate-arrived',
  'destiny': '/unhinged/fate-arrived',
  "it's fine": '/unhinged/its-fine',
  'its fine': '/unhinged/its-fine',
  "everything's fine": '/unhinged/its-fine',
  'everything is fine': '/unhinged/its-fine',
  'suddenly sideways': '/unhinged/suddenly-sideways',
  'sideways': '/unhinged/suddenly-sideways',
  'gone sideways': '/unhinged/suddenly-sideways',
  'everything has gone sideways': '/unhinged/suddenly-sideways',
  'sick note': '/unhinged/adulting-sick-note',
  'adulting sick note': '/unhinged/adulting-sick-note',
  'sick': '/unhinged/adulting-sick-note',
  'adulting': '/unhinged/adulting-sick-note',
  'its now fizzy': '/unhinged/its-now-fizzy',
  "it's now fizzy": '/unhinged/its-now-fizzy',
  'now fizzy': '/unhinged/its-now-fizzy',
  'fizzy': '/unhinged/its-now-fizzy',
  'random boulder': '/unhinged/random-boulder',
  'boulder': '/unhinged/random-boulder',
  'a boulder': '/unhinged/random-boulder',
  'rolling boulder': '/unhinged/random-boulder',
  'toys': '/unhinged/toys',
  'toy': '/unhinged/toys',
  'a toy': '/unhinged/toys',
  'whats that': '/unhinged/whats-that',
  "what's that": '/unhinged/whats-that',
  'over the hill': '/unhinged/whats-that',
  'coming over the hill': '/unhinged/whats-that',
  'childhood tales': '/cursed/childhood-tales',
  'cursed childhood tales': '/cursed/childhood-tales',
  'childhood tale': '/cursed/childhood-tales',
  'cursed tale': '/cursed/childhood-tales',
  'cursed tales': '/cursed/childhood-tales',
  'bedtime story': '/cursed/childhood-tales',
  // Plain 'furniture' stays with /unhinged/storage-buddies above.
  'cursed furniture': '/cursed/furniture',
  'haunted furniture': '/cursed/furniture',
  'cursed heirloom': '/cursed/heirloom',
  'heirloom': '/cursed/heirloom',
  'family heirloom': '/cursed/heirloom',
  'it grew legs': '/cursed/it-grew-legs',
  'grew legs': '/cursed/it-grew-legs',
  'legs': '/cursed/it-grew-legs',
  'bibbidi bobbidi boo': '/cursed/bibbidi-bobbidi-boo',
  'bibbity bobbity boo': '/cursed/bibbidi-bobbidi-boo',
  'fairy godmother': '/cursed/bibbidi-bobbidi-boo',
  'make a wish': '/cursed/bibbidi-bobbidi-boo',
  'unholy roast': '/merry/unholy-roast',
  'whats for dinner': '/merry/unholy-roast',
  "what's for dinner": '/merry/unholy-roast',
  'christmas dinner': '/merry/unholy-roast',
  'dinner': '/merry/unholy-roast',
  'cursed centrepiece': '/merry/cursed-centrepiece',
  'centrepiece': '/merry/cursed-centrepiece',
  'cursed centerpiece': '/merry/cursed-centrepiece',
  'centerpiece': '/merry/cursed-centrepiece',
  'cursed christmas tree': '/merry/cursed-centrepiece',
  'christmas tree': '/merry/cursed-centrepiece',
  'unhelpful helpers': '/merry/unhelpful-helpers',
  'helpers': '/merry/unhelpful-helpers',
  'santas helpers': '/merry/unhelpful-helpers',
  "santa's helpers": '/merry/unhelpful-helpers',
  'elves': '/merry/unhelpful-helpers',
  'substitute santa': '/merry/substitute-santa',
  'santa': '/merry/substitute-santa',
  'replacement santa': '/merry/substitute-santa',
  'father christmas': '/merry/substitute-santa',
  'cursed baubles': '/merry/cursed-baubles',
  'cursed bauble': '/merry/cursed-baubles',
  'baubles': '/merry/cursed-baubles',
  'bauble': '/merry/cursed-baubles'
};

// /merry is only open 1 December to 5 January, UK time (Lambda runs in
// UTC). Same window as MERRY_FROM and MERRY_TO in the API's config.php.
function merryOpen(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', month: 'numeric', day: 'numeric'
  }).formatToParts(now);
  const get = (type) => Number(parts.find(p => p.type === type).value);
  return get('month') === 12 || (get('month') === 1 && get('day') <= 5);
}

function callApi(path, queryParams = {}, method = 'GET', pileId = '') {
  const queryString = Object.keys(queryParams).length > 0
    ? '?' + Object.entries(queryParams).map(([k, v]) => k + '=' + encodeURIComponent(v)).join('&')
    : '';

  const options = {
    hostname: API_HOST,
    path: path + queryString,
    method: method,
    headers: {
      'User-Agent': 'AlexaSkill/1.0',
      'Accept': 'application/json',
      // Ask for uncompressed so we never have to decompress
      'Accept-Encoding': 'identity'
    }
  };
  if (pileId && PILE_SECRET) {
    options.headers['X-Chaos-Pile'] = pileId;
    options.headers['X-Chaos-Pile-Secret'] = PILE_SECRET;
  }

  // /unhinged endpoints have a 1-in-10 chance of returning a 418 "fell
  // into the void" response instead of real content - that's charming on
  // the web but just looks like a broken skill in voice. Retry once,
  // silently, so an Alexa user practically never sees it (odds of two
  // in a row are 1 in 100); only fall back to a generic line if the
  // retry hits it too.
  function attempt(retriesLeft) {
    return new Promise((resolve, reject) => {
      const request = https.request(options, (res) => {
        const chunks = [];
        res.on('data', chunk => { chunks.push(chunk); });
        res.on('end', () => {
          let body = Buffer.concat(chunks);
          const encoding = (res.headers['content-encoding'] || '').toLowerCase();

          // Decompress if the server compressed anyway
          try {
            if (encoding === 'gzip') body = zlib.gunzipSync(body);
            else if (encoding === 'br') body = zlib.brotliDecompressSync(body);
            else if (encoding === 'deflate') body = zlib.inflateSync(body);
          } catch (e) {
            console.error('Decompress error:', e.message);
          }

          const text = body.toString('utf8');

          // Handle redirects (https module does not follow them)
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            console.error('Unexpected redirect to:', res.headers.location);
            resolve('That wandered off somewhere it shouldn\'t have. Try again.');
            return;
          }

          if (res.statusCode === 418) {
            console.error('API returned 418, retries left:', retriesLeft);
            if (retriesLeft > 0) {
              resolve(attempt(retriesLeft - 1));
            } else {
              resolve('That one slipped away. Try again in a moment.');
            }
            return;
          }

          if (res.statusCode >= 400) {
            console.error('API returned status', res.statusCode, text.substring(0, 200));
            resolve('Something broke out there. Try again in a moment.');
            return;
          }

          try {
            resolve(formatResponse(JSON.parse(text)));
          } catch (e) {
            // Not JSON: speak the raw text
            resolve(text.substring(0, 500) || 'It came back with nothing to say.');
          }
        });
      });

      request.on('error', (error) => {
        console.error('API error:', error.message);
        resolve('I could not reach the chaos out there. Try again in a moment.');
      });

      // Kept well under Alexa's ~8s response window so a slow upstream
      // resolves to a friendly timeout instead of the skill going silent.
      request.setTimeout(4500, () => {
        request.destroy();
        console.error('API request timed out');
        resolve('That took too long to come back. Try again in a moment.');
      });

      request.end();
    });
  }

  return attempt(1);
}

// Keys that are machine-facing noise when spoken aloud. The API pairs
// human-readable fields (mass_human, total, remark) with raw machine
// ones (mass_kg, total_litres, probabilities, ids, timestamps) - we
// speak the human ones and skip the raw duplicates.
const SKIP_KEYS = new Set([
  'id', 'uuid', 'ip', 'url', 'href', 'link', 'timestamp', 'ts', 'since',
  'mass_kg', 'total_litres', 'boot_survival_probability', 'appendage',
  'outcome', 'from', 'up_to', 'of'
]);

// Object keys that are pure wrappers around detail - speak their
// contents without announcing the wrapper name ("tier 6. millstone",
// not "rock: tier 6. name millstone").
const UNWRAP_KEYS = new Set([
  'rock', 'munition', 'pile', 'impact', 'assessment', 'leaderboard',
  'details', 'detail', 'data', 'info'
]);

// Keys whose values are self-explanatory prose - read them WITHOUT a
// spoken label ("Largest cat alive", not "consequence: Largest cat alive").
const PROSE_KEYS = new Set([
  'instruction', 'remark', 'message', 'result', 'answer', 'advice',
  'excuse', 'reason', 'alibi', 'verdict', 'note', 'saying', 'quote',
  'text', 'line', 'consequence', 'name', 'label', 'scale', 'now_roughly',
  'contender', 'tier_explanation', 'equivalent', 'forecast', 'poke', 'fate',
  'reassurance', 'scenario', 'fizzy', 'dinner',
  'centrepiece', 'helpers', 'santa', 'bauble'
]);

// Join spoken fragments with clean punctuation (no double periods).
function joinSpoken(parts) {
  return parts
    .filter(Boolean)
    .map(p => p.trim().replace(/[.\s]+$/, '')) // strip trailing dots/space
    .filter(Boolean)
    .join('. ') + '.';
}

// Speak a value fully. Objects are walked; every string/number is included.
function speak(value, withLabels) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value.trim();
  if (typeof value === 'number') return String(value);
  if (typeof value === 'boolean') return value ? 'yes' : 'no';

  if (Array.isArray(value)) {
    const items = value.map((item, i) => {
      const s = speak(item, withLabels);
      if (!s) return '';
      return value.length > 1 ? 'Number ' + (i + 1) + ', ' + s : s;
    });
    return joinSpoken(items);
  }

  if (typeof value === 'object') {
    const parts = Object.entries(value)
      .filter(([k]) => !SKIP_KEYS.has(k.toLowerCase()))
      .map(([k, v]) => {
        const key = k.toLowerCase();
        const nested = (typeof v === 'object' && v !== null);

        // Wrapper objects: speak the contents, drop the wrapper name.
        if (nested && UNWRAP_KEYS.has(key)) {
          return speak(v, true);
        }

        const s = speak(v, nested ? true : withLabels);
        if (!s) return '';

        // Read narrative prose fields without a label; label everything
        // else (including nested detail) so numbers keep meaning.
        const label = k.replace(/_/g, ' ');
        if (!withLabels && !nested && PROSE_KEYS.has(key)) {
          return s;
        }
        return label + ': ' + s;
      });
    return joinSpoken(parts);
  }

  return String(value);
}

const MAX_SPEECH = 3000; // Alexa allows ~8000 chars; keep it sane

function formatResponse(data) {
  let out;

  if (typeof data === 'string') {
    out = data;
  } else if (Array.isArray(data)) {
    out = data.length === 0 ? 'Nothing to report.' : speak(data, true);
  } else if (typeof data === 'object' && data !== null) {
    out = speak(data, false);
  } else {
    out = String(data);
  }

  out = (out || '').trim();
  if (!out) return 'There was nothing to say about that.';
  return out.length > MAX_SPEECH ? out.substring(0, MAX_SPEECH) + '...' : out;
}

function buildResponse(message, shouldEnd, sessionAttributes) {
  // Never emit empty speech - Alexa replaces it with its own generic
  // "here's what I found" wrapper, so guarantee a non-empty string.
  let text = (message === undefined || message === null) ? '' : String(message).trim();
  if (!text && !shouldEnd) {
    text = 'There was nothing to say about that. Try another command.';
  }
  console.log('Speaking:', JSON.stringify(text));

  const response = {
    outputSpeech: {
      type: 'PlainText',
      text: text
    },
    shouldEndSession: shouldEnd
  };

  // If we are keeping the session open, add a reprompt so the mic
  // stays on and Alexa listens for the next command.
  if (!shouldEnd) {
    response.reprompt = {
      outputSpeech: {
        type: 'PlainText',
        text: 'What next? Try another command, or say stop to quit.'
      }
    };
  }

  return {
    version: '1.0',
    // Always set explicitly (even to {}) so a stale pendingReset flag
    // never lingers into a turn that didn't just ask about it.
    sessionAttributes: sessionAttributes || {},
    response: response
  };
}

exports.handler = async function(event, context) {
  try {
    console.log('Event:', JSON.stringify(event));

    const requestType = event.request.type;

    // Launch: "open api of chaos"
    if (requestType === 'LaunchRequest') {
      return buildResponse('Welcome to the API of Chaos. Here is what I can do. ' +
        'Kick: rocks, or munitions. ' +
        'Pound: dirt, check your pile, or the leaderboard. ' +
        'Excuses: for teams, social, oops, late, an alibi, or the in-laws. ' +
        'Ministry: gentle correction, or mandatory pet adoption. ' +
        'Cage: put your finger in the cage, try the cage with fictional creatures or haunted ones, or check your fingers. ' +
        'And unhinged: the eight ball, optimism, pessimism, advice, a non-committal answer, optimistic doom, turn it upside down, change something from solid to a jelly or liquid, choose your duck, gravity resigned, vengeful weather, wrongfall, poke, storage buddies, fate arrived, its fine, suddenly sideways, an adulting sick note, its now fizzy, a random boulder, toys, or whats that. ' +
        'And cursed: a childhood tale, cursed furniture, a family heirloom, it grew legs, or your fairy godmother. ' +
        (merryOpen() ? 'And merry: an unholy roast, a cursed centrepiece, unhelpful helpers, a substitute santa, or cursed baubles. ' : '') +
        'What would you like?', false);
    }

    // Session ended: acknowledge silently
    if (requestType === 'SessionEndedRequest') {
      return buildResponse('', true);
    }

    // Anything that is not an IntentRequest from here on
    if (requestType !== 'IntentRequest') {
      return buildResponse('I did not understand that.', true);
    }

    const intentName = event.request.intent.name;
    let path = null;
    let queryParams = {};

    // Safe slot access: slots object may be entirely absent
    const slots = (event.request.intent && event.request.intent.slots) || {};
    const slotValue = (name) => (slots[name] && slots[name].value) ? slots[name].value : null;

    const sessionAttrs = (event.session && event.session.attributes) || {};
    const pileId = pileIdFor(event);

    // Resetting a pile is destructive and cannot be undone, so it needs
    // an explicit yes before it happens - the pending state round-trips
    // through sessionAttributes between this turn and the next.
    if (intentName === 'AMAZON.YesIntent') {
      if (sessionAttrs.pendingReset) {
        const result = await callApi('/pound/dirt', {}, 'DELETE', pileId);
        return buildResponse(result, false);
      }
      return buildResponse('I am not sure what you are confirming. Try another command.', false);
    }
    if (intentName === 'AMAZON.NoIntent') {
      if (sessionAttrs.pendingReset) {
        return buildResponse('Okay, your pile stays as it is.', false);
      }
      return buildResponse('Okay. Try another command, or say stop to quit.', false);
    }
    if (intentName === 'ResetDirt') {
      return buildResponse('Resetting clears your pile back to zero and cannot be undone. Say yes to confirm, or no to cancel.', false, { pendingReset: true });
    }

    if (intentName === 'GetEndpoint') {
      const slot = slots.endpoint;
      const spoken = (slot && slot.value ? slot.value : '').toLowerCase().trim();

      // 1. Prefer Alexa's resolved canonical value (handles synonyms)
      let resolved = null;
      try {
        const res = slot.resolutions.resolutionsPerAuthority[0];
        if (res.status.code === 'ER_SUCCESS_MATCH') {
          resolved = res.values[0].value.name.toLowerCase().trim();
        }
      } catch (e) { /* no resolution present */ }

      // 2. Try resolved value, then raw spoken value
      path = (resolved && endpointMap[resolved]) || endpointMap[spoken];

      // 3. Fuzzy fallback: normalize and match against normalized keys
      if (!path) {
        const norm = s => s.replace(/[^a-z0-9]/g, '');
        const target = norm(spoken);
        for (const key of Object.keys(endpointMap)) {
          if (norm(key) === target) { path = endpointMap[key]; break; }
        }
      }

      if (!path) {
        console.error('Unmatched endpoint. spoken="' + spoken + '" resolved="' + resolved + '"');
        return buildResponse('I do not know that one. Try rocks, munitions, excuses, cage, unhinged, or cursed.', false);
      }

      if (slotValue('tier')) {
        queryParams.tier = slotValue('tier');
      }
    } else if (intentName === 'KickRocks') {
      path = '/kick/rocks';
      if (slotValue('tier')) {
        queryParams.tier = slotValue('tier');
      }
    } else if (intentName === 'KickMunitions') {
      path = '/kick/munitions';
    } else if (intentName === 'PoundDirt') {
      path = '/pound/dirt';
    } else if (intentName === 'HealthCheck') {
      path = '/healthz';
    } else if (intentName === 'AMAZON.HelpIntent') {
      return buildResponse('You can ask for rocks, munitions, excuses, cage games, unhinged answers, or something cursed.', false);
    } else if (intentName === 'AMAZON.StopIntent' || intentName === 'AMAZON.CancelIntent') {
      return buildResponse('Goodbye. You can also find the API of Chaos on the web at dumpsterfire dot U K.', true);
    } else if (intentName === 'AMAZON.FallbackIntent') {
      return buildResponse('I did not catch that. Try kick rocks, give me an excuse, or shake the eight ball.', false);
    }

    if (!path) {
      return buildResponse('I did not understand that. Try another command, or say stop to quit.', false);
    }

    if (path.startsWith('/merry/') && !merryOpen()) {
      return buildResponse('Christmas is closed until the first of December. Try another command.', false);
    }

    const result = await callApi(path, queryParams, 'GET', pileId);
    return buildResponse(result, false);

  } catch (error) {
    console.error('Error:', error);
    return buildResponse('That one broke. Try another command, or say stop to quit.', false);
  }
};
