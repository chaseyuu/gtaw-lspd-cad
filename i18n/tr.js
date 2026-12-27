/* Turkish language pack. Keys match en.js; {name} placeholders are filled at run time. */
(function (g) {
  var L = g.__C1_LANG = g.__C1_LANG || {};
  L.tr = {
    _name: 'Türkçe',

    /* Window and main menu */
    'win.min': 'Küçült',
    'win.max': 'Büyüt',
    'win.close': 'Kapat',
    'nav.aria': 'Ana menü',
    'nav.home': 'Ana Sayfa',
    'nav.calls': 'Çağrılar',
    'nav.units': 'Birimler',
    'nav.bolo': 'Bildiriler',
    'nav.dmv': 'DMV',

    /* Statuses */
    'st.avail': 'Müsait',
    'st.unavail': 'Müsait Değil',
    'st.enroute': 'Yöneliyor',
    'st.c6': 'Kod 6',
    'st.c6a': 'Kod 6 Adam',
    'st.c6c': 'Kod 6 Charles',
    'st.c6g': 'Kod 6 George',
    'st.c7': 'Kod 7',
    'st.tac': 'TAC',
    'st.backup': 'Desteğe Yöneliyor',
    'st.code': 'Kod',
    'st.respcall': 'Çağrıyı Yanıtlıyor: #{n}',

    /* Action bar */
    'act.aria': 'Durum kısayolları',
    'act.c6a': 'Kod 6A',
    'act.c6c': 'Kod 6C',
    'act.c6g': 'Kod 6G',
    'act.c7': 'Kod 7',
    'act.save': 'Kaydet',

    /* Command line and info row */
    'cmd.ph': 'Komutlar',
    'cmd.leave': 'Çağrı Kodundan Ayrıl',
    'cmd.clear': 'Çağrı Kodunu Temizle',
    'info.who': 'Çağrı Arayüzü: {cs}',
    'info.in': 'Giriş Yapıldı',
    'info.out': 'Giriş Yapılmadı',
    'info.msgs': 'Mesajlar',
    'info.day': 'Gündüz',
    'info.night': 'Gece',
    'info.theme': 'Gündüz ve gece arasında geçiş yap',
    'badge': 'Durum: {s}',

    /* My Unit */
    'my.title': 'Birimim',
    'my.cs': 'Çağrı Kodu',
    'my.type': 'Birim Türü',
    'my.status': 'Durum',
    'my.loc': 'Konum',
    'my.phone': 'Telefon Numarası',
    'my.getloc': 'Konumumu al',

    /* Unit types */
    'type.command': 'Command Staff',
    'type.supervisor': 'Supervisor',
    'type.patrol': 'Patrol',
    'type.specialized': 'Specialized',

    /* Calls */
    'calls.active': 'Aktif Çağrılar',
    'calls.done': 'Tamamlanmış Çağrılar',
    'calls.type': 'Tür',
    'calls.all': 'Tümü',
    'calls.911': '911',
    'calls.inc': 'Vakalar',
    'calls.new': 'Vaka Oluştur',
    'calls.no': 'Çağrı No',
    'calls.time': 'Saat',
    'calls.caller': 'Arayan',
    'calls.status': 'Durum',
    'calls.loc': 'Konum',
    'calls.units': 'Birimler',
    'calls.none.active': 'Aktif çağrı yok',
    'calls.none.done': 'Tamamlanmış çağrı yok',
    'calls.nounit': 'Yok',
    'calls.closer': 'Kapatan',
    'calls.respond': 'Müdahale Et',

    /* Call detail */
    'det.title': 'Çağrı #{n}',
    'det.generic': 'Çağrı',
    'det.active': 'Aktif Çağrı',
    'det.done': 'Tamamlanmış Çağrı',
    'det.loc': 'Çağrı Konumu: {x}',
    'det.f.no': 'Çağrı No',
    'det.f.type': 'Çağrı Türü',
    'det.t.911': '911',
    'det.t.inc': 'Vaka',
    'det.f.caller': 'Arayan',
    'det.f.status': 'Durum',
    'det.s.open': 'Açık',
    'det.s.closed': 'Kapatıldı',
    'det.f.prio': 'Öncelik',
    'det.f.time': 'Çağrı Zamanı',
    'det.f.loc': 'Konum',
    'det.f.desc': 'Açıklama',
    'det.f.units': 'Birimler',
    'det.none': 'Bulunmuyor',
    'det.log': 'Çağrı Kaydı',
    'det.comments': 'Yorumlar',
    'det.add': 'Ekle',
    'hud.title': 'Aktif Çağrı', 'hud.loc': 'Konum', 'hud.desc': 'Açıklama', 'hud.units': 'Birimler',
    'hud.comments': 'Yorumlar', 'hud.more': '▼ Devamı', 'hud.less': '▲ Gizle',
    'det.opened': 'Çağrı açıldı.',
    'det.closed': 'Çağrı kapatıldı.',
    'det.share': 'Paylaş',
    'det.agencies': 'Birlikler',
    'det.owner': 'sahip',
    'det.resp': 'Çağrıya Müdahale Et',
    'det.map': 'Haritada İşaretle',
    'det.close': 'Çağrıyı Kapat',
    'det.assign': 'Birim Ata',
    'det.add.ph': 'Bu olaya bir yorum ekleyin...',

    /* New incident */
    'inc.title': 'Yeni Vaka Oluştur',
    'inc.desc': 'Açıklama',
    'inc.loc': 'Konum',
    'inc.prio': 'Öncelik',
    'inc.prio.ph': 'Öncelik seçin',
    'inc.desc.ph': 'Olay açıklamasını girin...',
    'inc.loc.ph': 'Olay konumunu girin...',
    'inc.p1': '1 - Yüksek',
    'inc.p2': '2 - Orta',
    'inc.p3': '3 - Düşük',
    'inc.ok': 'Vaka Oluştur',
    'inc.cancel': 'İptal',

    /* Units */
    'units.title': 'Birimler',
    'units.search': 'İsme veya birime göre ara...',
    'units.clear': 'Aramayı temizle',
    'units.c.unit': 'Birim',
    'units.c.status': 'Durum',
    'units.c.type': 'Tür',
    'units.c.loc': 'Konum',
    'units.none': 'Eşleşen birim yok.',
    'units.add': 'Birime ekle',
    'units.map': 'Haritada göster',
    'units.call': 'Ara',

    /* Broadcasts (BOLO) */
    'bolo.title': 'Bildiriler',
    'bolo.msg': 'Bildiri Mesajı',
    'bolo.send': 'Bildiriyi Tüm Birimlere Gönder',
    'bolo.recent': 'Son Bildiriler',
    'bolo.c.time': 'Saat',
    'bolo.c.from': 'Gönderen',
    'bolo.c.unit': 'Birim',
    'bolo.c.bolo': 'Bildiri',
    'bolo.none': 'Bildiri yok',
    'bolo.none.sent': 'Henüz bir suç bildirisi gönderilmedi.',

    /* DMV */
    'dmv.title': 'Çalıntı Araçlar',
    'dmv.search': 'Plaka veya modele göre ara...',
    'dmv.c.time': 'Bildirim Saati',
    'dmv.c.plate': 'Plaka',
    'dmv.c.model': 'Model',
    'dmv.none': 'Eşleşen araç yok.',
    'dmv.actions': 'İşlemler',

    /* Messages */
    'msg.title': 'Mesajlar',
    'msg.list': 'Mesaj Listesi',
    'msg.c.time': 'Saat',
    'msg.c.from': 'Gönderen',
    'msg.c.msg': 'Mesaj',
    'msg.show': 'Mesajı Göster',
    'msg.send': 'Mesaj Gönder',
    'msg.reply': 'Yanıtla',
    'msg.replyall': 'Tümünü Yanıtla',
    'msg.to': 'Alıcılar',
    'msg.to.ph': 'Virgülle ayırın',
    'msg.body': 'Mesaj',
    'msg.go': 'Gönder',
    'msg.pick': 'Bir mesaj seçin.',
    'msg.m.from': 'Gönderen',
    'msg.m.to': 'Alıcı',
    'msg.m.time': 'Saat',
    'msg.all': 'Tüm Birimler',

    /* Settings */
    'set.title': 'Ayarlar',
    'set.size': 'Boyut',
    'set.theme': 'Tema',
    'set.th.default': 'Varsayılan',
    'set.th.dark': 'Koyu',
    'set.th.modern': 'Modern Koyu',
    'set.th.mpd': 'Modern Koyu (LSPD)',
    'set.th.msd': 'Modern Koyu (LSSD)',
    'set.light': 'Açık',
    'set.dark': 'Koyu (yakında)',
    'set.lang': 'Dil',
    'set.wtag': 'Watch Tag',
    'set.on': 'Açık',
    'set.off': 'Kapalı',
    'set.watch': 'Vardiya',
    'set.watch.auto': 'Otomatik (saate göre)',
    'set.w2': '2 (Day)',
    'set.w3': '3 (Graveyard)',
    'set.w4': '4 (Mid-Day)',
    'set.w5': '5 (Specialized)',
    'set.w6': '6 (Specialized)',
    'set.w7': '7 (Specialized)',

    /* General */
    'gen.none': 'Bulunmuyor.',
    'gen.clear': 'Temizle',
    'gen.months': 'OCA ŞUB MAR NİS MAY HAZ TEM AĞU EYL EKİ KAS ARA',
    'gen.taskbar': 'Görev çubuğu',

    /* What the game's own CAD prints, in this language. The code recognises the original CAD through
     * these tables instead of hard-coded text. Patterns are regular-expression fragments (lower case,
     * because the page text is lower-cased before it is compared). */
    _game: {
      labels: {   // exact labels of the top buttons and tabs
        avail: ['müsait'], unavail: ['müsait değil'], resp: ['yolda'], c6: ['code 6'], stolen: ['çalıntı araçlar'],
        msgs: ['mesajlar'], myunit: ['birimim'], incidents: ['olaylar'], bolo: ['bolo'], units: ['birimler']
      },
      types: { command: ['komuta kademesi', 'komuta'], supervisor: ['amir'], patrol: ['devriye'], specialized: ['özel', 'özel birim'] },
      status: { avail: ['müsait'], unavail: ['müsait değil'], enroute: ['yolda'], backup: ['destek için yolda'], tac: ["tac'ta"] },
      buttons: {  // original action-bar buttons
        'act.c6a': ['code 6 adam'], 'act.c6c': ['code 6 charles'], 'act.c7': ['code 7'],
        'st.tac': ["tac'ta"], 'st.backup': ['destek için yolda']
      },
      commands: {  // command-bar words and the matching original buttons
        'cmd.leave': { type: ['ayrıl', 'ayril', 'çağrı kodundan ayrıl'], btn: ['çağrı kodundan ayrıl'] },
        'cmd.clear': { type: ['temizle', 'çağrı kodunu temizle'], btn: ['çağrı kodunu temizle'] }
      },
      native: {   // values and labels sent to or looked up in the original CAD
        types: ['Devriye', 'Özel Birim'],
        fields: { cs: ['Çağrı Kodu'], st: ['Durum'], lc: ['Konum'], ph: ['Telefon Numarası'] }
      },
      patterns: {
        'f.share': 'paylaş', 'f.resp': 'müdahale', 'f.map': 'harita|işaretle', 'f.close': 'kapat', 'f.assign': '^birim ata',
        'inc.desc': 'açıklama', 'inc.loc': 'konum', 'inc.prio.ph': 'öncelik seçin', 'inc.prio': 'öncelik', 'inc.cancel': 'iptal',
        'det.no': '(?:çağrı|olay|kayıt) no', 'det.caller': 'arayan', 'det.time': 'saat|zaman', 'det.status': 'durum',
        'set.title': 'ayarlar', 'set.size': 'boyut|ölçek', 'set.theme': 'tema',
        'th.default': 'varsayılan', 'th.mpd': 'modern koyu \\(lspd', 'th.msd': 'modern koyu \\(lssd', 'th.modern': 'modern koyu$', 'th.dark': 'koyu$',
        'wide': 'konum|açıklama|durum açıklaması|birimler|müdahale eden|yanıt veren',
        'log.subject': 'olay|[çÇ]a[ğĞ]r[ıI]', 'log.verb': 'a[çÇ][ıI]ld[ıI]|olu[şŞ]turuldu', 'log.closed': 'kapat[ıI]ld[ıI]', 'status.call': 'çağrısına gidiyor|olayına gidiyor', 'none': '^yok$',
        'comments.none': 'henüz yorum yok', 'det.units': 'müdahale eden birimler',
        'badge.unavail': 'müsait değil', 'badge.go': 'yolda|yönel|gidiyor', 'badge.backup': 'destek', 'badge.code': 'kod',
        'prio.high': 'yüksek', 'prio.mid': 'orta', 'prio.low': 'düşük',
        'bolo.empty': 'henüz|bolo yok', 'msg.all': 'tümü', 'msg.reply': 'yanıt', 'msg.send': 'gönder'
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);
