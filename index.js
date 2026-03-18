const TelegramBot = require('node-telegram-bot-api');
const fetch = require('node-fetch');
require('dotenv').config();

// ========== KONFIGURASI AWAL ==========
const token = process.env.BOT_TOKEN;


if (!token) {
    console.error('🚨 TOKEN GA ADA! Cek file .env lo.');
    process.exit(1);
}

const bot = new TelegramBot(token, { polling: true });

// Error handling polling
bot.on('polling_error', (error) => {
    console.log('🛑 Polling error:', error);
});

console.log('🤖 Bot SUPER aktif! Lagi nunggu perintah...');
console.log('⏰', new Date().toLocaleString('id-ID'));

// ========== DATABASE SEDERHANA (IN-MEMORY) ==========
const userData = {};
const chatStates = {};

// ========== FUNGSI PEMBANTU ==========
function getRandomElement(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function formatUserInfo(user) {
    return `
📌 *INFO USER:*
• Nama: ${user.first_name || '-'} ${user.last_name || ''}
• Username: ${user.username ? '@' + user.username : '-'}
• ID: ${user.id}
• Bahasa: ${user.language_code || '-'}
• Premium: ${user.is_premium ? '✅ Ya' : '❌ Tidak'}
    `;
}

function prosesTebakan(chatId, jawaban, namaUser = 'User') {
    const state = chatStates[chatId];
    
    if (!state || state.game !== 'tebak') return false;
    
    state.attempts++;
    
    if (jawaban === state.angka) {
        bot.sendMessage(chatId, `✅ *BENAR!* 🎉\nAngkanya ${state.angka}\nPercobaan: ${state.attempts}\n\nMakasih udah main, ${namaUser}!`, { parse_mode: 'Markdown' });
        delete chatStates[chatId];
        return true;
    } else if (jawaban < state.angka) {
        bot.sendMessage(chatId, `🔻 *Terlalu kecil!* Coba lagi. (Percobaan ke-${state.attempts})`, { parse_mode: 'Markdown' });
        return false;
    } else {
        bot.sendMessage(chatId, `🔺 *Terlalu besar!* Coba lagi. (Percobaan ke-${state.attempts})`, { parse_mode: 'Markdown' });
        return false;
    }
}

// ========== HANDLER PERINTAH ==========

// /start
bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    const firstName = msg.from.first_name || 'bro';
    const userId = msg.from.id;
    
    if (!userData[userId]) {
        userData[userId] = {
            firstSeen: new Date(),
            nama: firstName,
            username: msg.from.username,
            chatCount: 0
        };
    }
    
    bot.sendMessage(chatId, `Halo *${firstName}*! 👋\n\nGw *SUPER BOT* hasil bikinan pake VS Code + Telegram Web.\nKetik /help buat liat semua perintah.`, { parse_mode: 'Markdown' });
});

// /help
bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '📋 *DAFTAR PERINTAH:*\n/start, /help, /menu, /id, /info, /profile, /cuy, /siapa, /sticker, /meme, /gif, /quote, /kata, /bacot, /game, /tebak, /stalk, /hack, /save, /load, /listdata, /resetdata, /weather, /panel, /setting', { parse_mode: 'Markdown' });
});

// /menu
bot.onText(/\/menu/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, '🔽 *PILIH MENU:*', {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: 'ℹ️ Info Bot', callback_data: 'menu_info' }],
                [{ text: '📊 Statistik', callback_data: 'menu_stats' }],
                [{ text: '🎮 Game', callback_data: 'menu_game' }],
                [{ text: '🛠️ Tools', callback_data: 'menu_tools' }],
                [{ text: '👤 Profile', callback_data: 'menu_profile' }],
                [{ text: '⚙️ Setting', callback_data: 'menu_setting' }]
            ]
        }
    });
});

// CALLBACK QUERY HANDLER (SATU-SATUNYA)
bot.on('callback_query', async (callbackQuery) => {
    const msg = callbackQuery.message;
    const data = callbackQuery.data;
    const chatId = msg.chat.id;
    const messageId = msg.message_id;
    
    await bot.answerCallbackQuery(callbackQuery.id);
    
    switch(data) {
        case 'menu_info':
            bot.editMessageText('🤖 *INFO BOT:*\n• Nama: Super Bot\n• Versi: 2.0\n• Creator: Anak VSCODE', {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: { inline_keyboard: [[{ text: '🔙 Kembali', callback_data: 'menu_back' }]] }
            });
            break;
            
        case 'menu_stats':
            bot.editMessageText(`📊 *STATISTIK:*\n• Total User: ${Object.keys(userData).length}`, {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: { inline_keyboard: [[{ text: '🔙 Kembali', callback_data: 'menu_back' }]] }
            });
            break;
            
        case 'menu_game':
            bot.editMessageText('🎮 *PILIH GAME:*', {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: '🔢 Tebak Angka', callback_data: 'game_tebak' }],
                        [{ text: '🎲 Dadu', callback_data: 'game_dadu' }],
                        [{ text: '🪙 Koin', callback_data: 'game_koin' }],
                        [{ text: '🔙 Kembali', callback_data: 'menu_back' }]
                    ]
                }
            });
            break;
            
        case 'menu_tools':
            bot.editMessageText('🛠️ *TOOLS:*\nKetik /help', {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: { inline_keyboard: [[{ text: '🔙 Kembali', callback_data: 'menu_back' }]] }
            });
            break;
            
        case 'menu_profile':
            bot.editMessageText(formatUserInfo(callbackQuery.from), {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: { inline_keyboard: [[{ text: '🔙 Kembali', callback_data: 'menu_back' }]] }
            });
            break;
            
        case 'menu_setting':
            bot.editMessageText('⚙️ *PENGATURAN:*', {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: '🔔 Notif On', callback_data: 'notif_on' }],
                        [{ text: '🔕 Notif Off', callback_data: 'notif_off' }],
                        [{ text: '🌐 Bahasa', callback_data: 'language' }],
                        [{ text: '🔙 Kembali', callback_data: 'menu_back' }]
                    ]
                }
            });
            break;
            
        case 'menu_back':
            bot.editMessageText('🔽 *PILIH MENU:*', {
                chat_id: chatId,
                message_id: messageId,
                parse_mode: 'Markdown',
                reply_markup: {
                    inline_keyboard: [
                        [{ text: 'ℹ️ Info Bot', callback_data: 'menu_info' }],
                        [{ text: '📊 Statistik', callback_data: 'menu_stats' }],
                        [{ text: '🎮 Game', callback_data: 'menu_game' }],
                        [{ text: '🛠️ Tools', callback_data: 'menu_tools' }],
                        [{ text: '👤 Profile', callback_data: 'menu_profile' }],
                        [{ text: '⚙️ Setting', callback_data: 'menu_setting' }]
                    ]
                }
            });
            break;
            
        // Game handlers
        case 'game_tebak':
            chatStates[chatId] = {
                game: 'tebak',
                angka: Math.floor(Math.random() * 10) + 1,
                attempts: 0
            };
            bot.sendMessage(chatId, '🔢 *TEBAK ANGKA*\nSaya udah milih angka 1-10. Coba tebak!', { parse_mode: 'Markdown' });
            break;
            
        case 'game_dadu':
            bot.sendMessage(chatId, `🎲 *DADU*\nHasil: *${Math.floor(Math.random() * 6) + 1}*`, { parse_mode: 'Markdown' });
            break;
            
        case 'game_koin':
            bot.sendMessage(chatId, `🪙 *KOIN*\nHasil: *${Math.random() < 0.5 ? '👑 Gambar' : '💀 Angka'}*`, { parse_mode: 'Markdown' });
            break;
            
        // Setting handlers
        case 'notif_on':
            bot.sendMessage(chatId, '🔔 Notifikasi aktif');
            break;
            
        case 'notif_off':
            bot.sendMessage(chatId, '🔕 Notifikasi mati');
            break;
            
        case 'language':
            bot.sendMessage(chatId, '🌐 Bahasa: Indonesia');
            break;
            
        default:
            bot.sendMessage(chatId, `Lo milih: ${data}`);
    }
});

// /id
bot.onText(/\/id/, (msg) => {
    bot.sendMessage(msg.chat.id, `🆔 *ID lo:* \`${msg.from.id}\``, { parse_mode: 'Markdown' });
});

// /info
bot.onText(/\/info/, (msg) => {
    bot.sendMessage(msg.chat.id, formatUserInfo(msg.from), { parse_mode: 'Markdown' });
});

// /profile
bot.onText(/\/profile/, (msg) => {
    const userId = msg.from.id;
    if (!userData[userId]) {
        userData[userId] = { firstSeen: new Date(), chatCount: 0 };
    }
    bot.sendMessage(msg.chat.id, `👤 *PROFILE:*\n• ID: \`${userId}\`\n• Join: ${userData[userId].firstSeen.toLocaleDateString()}\n• Chat: ${userData[userId].chatCount}`, { parse_mode: 'Markdown' });
});

// /cuy
bot.onText(/\/cuy/, (msg) => {
    bot.sendMessage(msg.chat.id, getRandomElement(['cuuuuyyyy 🤙', 'cuyyyyy 🔥', 'cuyyyy! 👊']));
});

// /siapa
bot.onText(/\/siapa/, (msg) => {
    bot.sendMessage(msg.chat.id, getRandomElement(['Gw bot, lu siapa?', 'Siapa? Gw ya gw.', 'Nanya mulu, gw bot tau!']));
});

// /sticker
bot.onText(/\/sticker/, (msg) => {
    bot.sendSticker(msg.chat.id, 'CAACAgUAAxkBAAEMjklkL0UoEOXIfSMEim3K6m3N0L7clAACnQMAAixQQlTpf9r-dm78-zAE');
});

// /meme - VERSI API
bot.onText(/\/meme/, async (msg) => {
    const chatId = msg.chat.id;
    
    try {
        // Pake API meme gratis
        const response = await fetch('https://meme-api.com/gimme');
        const data = await response.json();
        
        if (data.url) {
            bot.sendPhoto(chatId, data.url, { 
                caption: `😂 *${data.title}*\n👍 ${data.ups} | r/${data.subreddit}`, 
                parse_mode: 'Markdown' 
            });
        } else {
            throw new Error('No URL');
        }
    } catch (err) {
        console.log('Meme API error, pake fallback:', err.message);
        
        // Fallback ke gambar lokal
        const fallbackMemes = [
            'https://i.imgflip.com/30b1gx.jpg',
            'https://i.imgflip.com/1g8my4.jpg'
        ];
        bot.sendPhoto(chatId, fallbackMemes[Math.floor(Math.random() * fallbackMemes.length)], {
            caption: '😂 *Meme (fallback)*',
            parse_mode: 'Markdown'
        });
    }
});

// ========== KONFIGURASI GIPHY API ==========
const GIPHY_API_KEY = process.env.GIPHY_API_KEY || 'F3QsbqSJLBQw9DX5aIe0C3eUVJQBiXo2';

// Fungsi search GIF
async function searchGiphy(query) {
    try {
        const url = `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(query)}&limit=20&rating=g`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            const randomIndex = Math.floor(Math.random() * data.data.length);
            return data.data[randomIndex].images.original.url;
        }
        return null;
    } catch (error) {
        console.error('Giphy search error:', error);
        return null;
    }
}

// Fungsi random GIF (trending)
async function randomGiphy() {
    try {
        const url = `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=20&rating=g`;
        const response = await fetch(url);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            const randomIndex = Math.floor(Math.random() * data.data.length);
            return data.data[randomIndex].images.original.url;
        }
        return null;
    } catch (error) {
        console.error('Giphy trending error:', error);
        return null;
    }
}

// Fallback GIF
const FALLBACK_GIFS = [
    'https://media.tenor.com/-I2YdTQlIuUAAAAC/meme.gif',
    'https://media.tenor.com/5VgXrqLgF9cAAAAC/roll-safe.gif',
    'https://media.tenor.com/9GAnmjmkR4QAAAAC/this-is-fine.gif',
    'https://media.tenor.com/9X0Y9HrZl3cAAAAC/troll-face.gif'
];

// ========== HANDLER GIF ==========

// 1. /gif random
bot.onText(/\/gif$/, async (msg) => {
    const chatId = msg.chat.id;
    
    bot.sendChatAction(chatId, 'upload_video');
    
    try {
        const gifUrl = await randomGiphy();
        
        if (gifUrl) {
            await bot.sendAnimation(chatId, gifUrl, { 
                caption: '🎲 *GIF Random dari Giphy*', 
                parse_mode: 'Markdown' 
            });
        } else {
            throw new Error('No GIF from API');
        }
    } catch (err) {
        console.log('Giphy error, pake fallback:', err.message);
        const fallbackGif = FALLBACK_GIFS[Math.floor(Math.random() * FALLBACK_GIFS.length)];
        bot.sendAnimation(chatId, fallbackGif, { 
            caption: '⚠️ *GIF Fallback (API error)*', 
            parse_mode: 'Markdown' 
        });
    }
});

// 2. /gif [kata kunci] - Search GIF spesifik
bot.onText(/\/gif (.+)/, async (msg, match) => {
    const chatId = msg.chat.id;
    const query = match[1].trim();
    
    bot.sendChatAction(chatId, 'upload_video');
    
    try {
        const gifUrl = await searchGiphy(query);
        
        if (gifUrl) {
            await bot.sendAnimation(chatId, gifUrl, { 
                caption: `🔍 *GIF: ${query}*`, 
                parse_mode: 'Markdown' 
            });
        } else {
            bot.sendMessage(chatId, `❌ Gak nemu GIF "${query}". Coba kata kunci lain.`);
        }
    } catch (err) {
        console.error('Search error:', err);
        bot.sendMessage(chatId, `❌ Error pas nyari GIF. Coba /gif aja.`);
    }
});

// 3. /gif trending - GIF trending
bot.onText(/\/gif trending/, async (msg) => {
    const chatId = msg.chat.id;
    
    bot.sendChatAction(chatId, 'upload_video');
    
    try {
        const gifUrl = await randomGiphy();
        if (gifUrl) {
            await bot.sendAnimation(chatId, gifUrl, { 
                caption: '📈 *GIF Trending*', 
                parse_mode: 'Markdown' 
            });
        } else {
            bot.sendMessage(chatId, '❌ Gagal ambil GIF trending.');
        }
    } catch (err) {
        bot.sendMessage(chatId, '❌ Error ambil trending.');
    }
});

// 4. /gif [angka] - kirim beberapa GIF
bot.onText(/\/gif (\d+)$/, async (msg, match) => {
    const chatId = msg.chat.id;
    let count = parseInt(match[1]);
    count = Math.min(count, 5);
    
    bot.sendMessage(chatId, `🔍 Nyari ${count} GIF random...`);
    
    for (let i = 0; i < count; i++) {
        bot.sendChatAction(chatId, 'upload_video');
        const gifUrl = await randomGiphy();
        if (gifUrl) {
            bot.sendAnimation(chatId, gifUrl);
            await new Promise(r => setTimeout(r, 500));
        }
    }
});

// /quote
bot.onText(/\/quote/, (msg) => {
    bot.sendMessage(msg.chat.id, `💭 *Quote:*\n_"${getRandomElement(['Hidup itu seperti sepeda', 'Jangan nunggu besok', 'Lo bisa karena biasa'])}"_`, { parse_mode: 'Markdown' });
});

// /kata
bot.onText(/\/kata/, (msg) => {
    bot.sendMessage(msg.chat.id, getRandomElement(['Kata siapa?', 'Kata lo?', 'Kata gw?']));
});

// /bacot
bot.onText(/\/bacot/, (msg) => {
    bot.sendMessage(msg.chat.id, `💬 *Bacot:* ${getRandomElement(['Lo tau gak? Gw ini bot', 'Hari ini cerah', 'Capek jadi bot'])}`, { parse_mode: 'Markdown' });
});

// /game
bot.onText(/\/game/, (msg) => {
    const chatId = msg.chat.id;
    chatStates[chatId] = {
        game: 'tebak',
        angka: Math.floor(Math.random() * 10) + 1,
        attempts: 0
    };
    bot.sendMessage(chatId, '🎮 *GAME TEBAK ANGKA DIMULAI!*\nKirim angka 1-10 buat nebak.', { parse_mode: 'Markdown' });
});

// /tebak
bot.onText(/\/tebak ?(\d*)/, (msg, match) => {
    const chatId = msg.chat.id;
    if (!chatStates[chatId] || chatStates[chatId].game !== 'tebak') {
        return bot.sendMessage(chatId, '❌ Gak ada game. Mulai dengan /game');
    }
    if (!match[1]) return bot.sendMessage(chatId, '❌ Format: /tebak 5');
    
    const jawaban = parseInt(match[1]);
    if (isNaN(jawaban)) return bot.sendMessage(chatId, '❌ Pake angka!');
    
    prosesTebakan(chatId, jawaban, msg.from.first_name);
});

// /stalk
bot.onText(/\/stalk (.+)/, (msg, match) => {
    bot.sendMessage(msg.chat.id, `🕵️ *STALK ${match[1]}*\n• Nama: John Doe\n• Umur: 25\n⚠️ MOCK DATA`, { parse_mode: 'Markdown' });
});

// /hack
bot.onText(/\/hack (.+)/, (msg, match) => {
    const chatId = msg.chat.id;
    bot.sendMessage(chatId, `🔐 *MULAI HACK ${match[1]}...*`);
    setTimeout(() => bot.sendMessage(chatId, '💀 *HACK COMPLETE!* (cuma joke)'), 3000);
});

// /save
bot.onText(/\/save (.+)/, (msg, match) => {
    const userId = msg.from.id;
    const input = match[1].split(' ');
    if (input.length < 2) return bot.sendMessage(msg.chat.id, '❌ Format: /save key value');
    
    if (!userData[userId]) userData[userId] = { saved: {} };
    if (!userData[userId].saved) userData[userId].saved = {};
    
    userData[userId].saved[input[0]] = input.slice(1).join(' ');
    bot.sendMessage(msg.chat.id, `✅ Data disimpan: ${input[0]}`);
});

// /load
bot.onText(/\/load (.+)/, (msg, match) => {
    const userId = msg.from.id;
    const key = match[1];
    
    if (!userData[userId]?.saved?.[key]) {
        return bot.sendMessage(msg.chat.id, `❌ Key ${key} gak ada`);
    }
    bot.sendMessage(msg.chat.id, `📂 ${key}: ${userData[userId].saved[key]}`);
});

// /listdata
bot.onText(/\/listdata/, (msg) => {
    const userId = msg.from.id;
    if (!userData[userId]?.saved || Object.keys(userData[userId].saved).length === 0) {
        return bot.sendMessage(msg.chat.id, '📭 Kosong');
    }
    const list = Object.keys(userData[userId].saved).map(k => `• ${k}`).join('\n');
    bot.sendMessage(msg.chat.id, `📋 *DATA:*\n${list}`, { parse_mode: 'Markdown' });
});

// /resetdata
bot.onText(/\/resetdata/, (msg) => {
    const userId = msg.from.id;
    if (userData[userId]) userData[userId].saved = {};
    bot.sendMessage(msg.chat.id, '✅ Data direset');
});

// /weather
bot.onText(/\/weather (.+)/, (msg, match) => {
    bot.sendMessage(msg.chat.id, `☀️ *Cuaca ${match[1]}:* Cerah, 25°C`, { parse_mode: 'Markdown' });
});

// /panel
bot.onText(/\/panel/, (msg) => {
    if (msg.from.id !== 123456789) return bot.sendMessage(msg.chat.id, '❌ Lo bukan owner!');
    bot.sendMessage(msg.chat.id, `🛠️ *PANEL:*\n• User: ${Object.keys(userData).length}`, { parse_mode: 'Markdown' });
});

// /setting (kalo diketik manual)
bot.onText(/\/setting/, (msg) => {
    bot.sendMessage(msg.chat.id, '⚙️ *SETTING:*', {
        parse_mode: 'Markdown',
        reply_markup: {
            inline_keyboard: [
                [{ text: '🔔 Notif On', callback_data: 'notif_on' }],
                [{ text: '🔕 Notif Off', callback_data: 'notif_off' }],
                [{ text: '🌐 Bahasa', callback_data: 'language' }]
            ]
        }
    });
});

// ========== HANDLER PESAN BIASA ==========
bot.on('message', (msg) => {
    const chatId = msg.chat.id;
    const userId = msg.from.id;
    const text = msg.text;
    
    if (userData[userId]) {
        userData[userId].chatCount = (userData[userId].chatCount || 0) + 1;
    }
    
    if (text && text.startsWith('/')) return;
    
    console.log(`📨 ${msg.from.username || msg.from.first_name}: ${text || '[non-text]'}`);
    
    // CEK GAME
    if (chatStates[chatId]?.game === 'tebak' && text) {
        const angka = parseInt(text);
        if (!isNaN(angka) && angka >= 1 && angka <= 10) {
            prosesTebakan(chatId, angka, msg.from.first_name);
            return;
        } else if (!isNaN(angka)) {
            bot.sendMessage(chatId, '⚠️ Angka harus 1-10!');
            return;
        }
    }
    
    // BALASAN RANDOM
    if (msg.sticker) {
        bot.sendMessage(chatId, getRandomElement(['Stiker lo lucu', '👾', 'Mantap']));
    } else if (msg.photo) {
        bot.sendMessage(chatId, '📸 Foto lo keren!');
    } else if (msg.video) {
        bot.sendMessage(chatId, '🎥 Video lo mantap');
    } else if (text) {
        if (text.toLowerCase().includes('assalamualaikum')) {
            bot.sendMessage(chatId, 'Waalaikumsalam');
        } else if (text.toLowerCase().includes('anjing')) {
            bot.sendMessage(chatId, 'Bahasa lo kasar 🐷');
        } else {
            bot.sendMessage(chatId, getRandomElement(['Hmm?', 'Ada apa?', '👀', 'Ketik /help']));
        }
    }
});

// ========== ERROR HANDLER ==========
process.on('uncaughtException', (err) => console.error('❌', err));
process.on('unhandledRejection', (err) => console.error('❌', err));

console.log('✅ Bot siap!');