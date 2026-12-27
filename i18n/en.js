/* English language pack. Keys match tr.js; {name} placeholders are filled at run time. */
(function (g) {
  var L = g.__C1_LANG = g.__C1_LANG || {};
  L.en = {
    _name: 'English',

    /* Window and main menu */
    'win.min': 'Minimize',
    'win.max': 'Maximize',
    'win.close': 'Close',
    'nav.aria': 'Main menu',
    'nav.home': 'Home',
    'nav.calls': 'Calls',
    'nav.units': 'Units',
    'nav.bolo': 'Broadcasts',
    'nav.dmv': 'DMV',

    /* Statuses */
    'st.avail': 'Available',
    'st.unavail': 'Unavailable',
    'st.enroute': 'Responding',
    'st.c6': 'Code 6',
    'st.c6a': 'Code 6 Adam',
    'st.c6c': 'Code 6 Charles',
    'st.c6g': 'Code 6 George',
    'st.c7': 'Code 7',
    'st.tac': 'TAC',
    'st.backup': 'Responding to Backup',
    'st.code': 'Code',
    'st.respcall': 'Responding to Call: #{n}',

    /* Action bar */
    'act.aria': 'Status shortcuts',
    'act.c6a': 'Code 6A',
    'act.c6c': 'Code 6C',
    'act.c6g': 'Code 6G',
    'act.c7': 'Code 7',
    'act.save': 'Save',

    /* Command line and info row */
    'cmd.ph': 'Enter Commands',
    'cmd.leave': 'Leave Call Sign',
    'cmd.clear': 'Clear Call Sign',
    'info.who': 'Call Sign: {cs}',
    'info.in': 'Logged In',
    'info.out': 'Not Logged In',
    'info.msgs': 'Messages',
    'info.day': 'Day',
    'info.night': 'Night',
    'info.theme': 'Switch between day and night',
    'badge': 'Status: {s}',

    /* My Unit */
    'my.title': 'My Unit',
    'my.cs': 'Call Sign',
    'my.type': 'Unit Type',
    'my.status': 'Status',
    'my.loc': 'Location',
    'my.phone': 'Phone Number',
    'my.getloc': 'Use my location',

    /* Unit types */
    'type.command': 'Command Staff',
    'type.supervisor': 'Supervisor',
    'type.patrol': 'Patrol',
    'type.specialized': 'Specialized',

    /* Calls */
    'calls.active': 'Active Calls',
    'calls.done': 'Completed Calls',
    'calls.type': 'Type',
    'calls.all': 'All',
    'calls.911': '911',
    'calls.inc': 'Incidents',
    'calls.new': 'Create Incident',
    'calls.no': 'Call #',
    'calls.time': 'Time',
    'calls.caller': 'Caller',
    'calls.status': 'Status',
    'calls.loc': 'Location',
    'calls.units': 'Units',
    'calls.none.active': 'No active calls',
    'calls.none.done': 'No completed calls',
    'calls.nounit': 'None',
    'calls.respond': 'Respond',

    /* Call detail */
    'det.title': 'Call #{n}',
    'det.generic': 'Call',
    'det.active': 'Active Call',
    'det.done': 'Completed Call',
    'det.loc': 'Call Location: {x}',
    'det.f.no': 'Call #',
    'det.f.type': 'Call Type',
    'det.t.911': '911',
    'det.t.inc': 'Incident',
    'det.f.caller': 'Caller',
    'det.f.status': 'Status',
    'det.s.open': 'Open',
    'det.s.closed': 'Closed',
    'det.f.prio': 'Priority',
    'det.f.time': 'Call Received',
    'det.f.loc': 'Location',
    'det.f.desc': 'Description',
    'det.f.units': 'Units',
    'det.none': 'None',
    'det.log': 'Call Log',
    'det.comments': 'Comments',
    'det.add': 'Add',
    'hud.title': 'Active Incident', 'hud.loc': 'Location', 'hud.desc': 'Description', 'hud.units': 'Units',
    'hud.comments': 'Comments', 'hud.more': '▼ More', 'hud.less': '▲ Less',
    'det.opened': 'Call opened.',
    'det.closed': 'Call closed.',
    'det.share': 'Share',
    'det.agencies': 'Agencies',
    'det.owner': 'owner',
    'det.resp': 'Respond to Call',
    'det.map': 'Mark on Map',
    'det.close': 'Close Call',

    /* New incident */
    'inc.title': 'New Incident',
    'inc.desc': 'Description',
    'inc.loc': 'Location',
    'inc.prio': 'Priority',
    'inc.prio.ph': 'Select priority',
    'inc.p1': '1 - High',
    'inc.p2': '2 - Medium',
    'inc.p3': '3 - Low',
    'inc.ok': 'Create Incident',
    'inc.cancel': 'Cancel',

    /* Units */
    'units.title': 'Units',
    'units.search': 'Search by name or unit...',
    'units.clear': 'Clear search',
    'units.c.unit': 'Unit',
    'units.c.status': 'Status',
    'units.c.type': 'Type',
    'units.c.loc': 'Location',
    'units.none': 'No matching units.',
    'units.add': 'Add to unit',
    'units.map': 'Show on map',
    'units.call': 'Call',

    /* Broadcasts (BOLO) */
    'bolo.title': 'Broadcasts',
    'bolo.msg': 'Broadcast Message',
    'bolo.send': 'Send Broadcast to All Units',
    'bolo.recent': 'Recent Broadcasts',
    'bolo.c.time': 'Time',
    'bolo.c.from': 'Sender',
    'bolo.c.unit': 'Unit',
    'bolo.c.bolo': 'Broadcast',
    'bolo.none': 'No Broadcasts',
    'bolo.none.sent': 'No broadcasts have been sent yet.',

    /* DMV */
    'dmv.title': 'Stolen Vehicles',
    'dmv.search': 'Search by plate or model...',
    'dmv.c.time': 'Reported',
    'dmv.c.plate': 'Plate',
    'dmv.c.model': 'Model',
    'dmv.none': 'No matching vehicles.',
    'dmv.actions': 'Actions',

    /* Messages */
    'msg.title': 'Messages',
    'msg.list': 'Message List',
    'msg.c.time': 'Time',
    'msg.c.from': 'From',
    'msg.c.msg': 'Message',
    'msg.show': 'View Message',
    'msg.send': 'Send Message',
    'msg.reply': 'Reply',
    'msg.replyall': 'Reply All',
    'msg.to': 'Recipients',
    'msg.to.ph': 'Separate with commas',
    'msg.body': 'Message',
    'msg.go': 'Send',
    'msg.pick': 'Select a message.',
    'msg.m.from': 'From',
    'msg.m.to': 'To',
    'msg.m.time': 'Time',
    'msg.all': 'All Units',

    /* Settings */
    'set.title': 'Settings',
    'set.size': 'Size',
    'set.theme': 'Theme',
    'set.light': 'Light',
    'set.dark': 'Dark (soon)',
    'set.lang': 'Language',
    'set.wtag': 'Watch Tag',
    'set.on': 'On',
    'set.off': 'Off',
    'set.watch': 'Watch',
    'set.watch.auto': 'Auto (by time)',
    'set.w2': '2 (Day)',
    'set.w3': '3 (Graveyard)',
    'set.w4': '4 (Mid-Day)',
    'set.w5': '5 (Specialized)',
    'set.w6': '6 (Specialized)',
    'set.w7': '7 (Specialized)',

    /* General */
    'gen.none': 'None.',
    'gen.clear': 'Clear',
    'gen.taskbar': 'Taskbar',

    /* What the game's own CAD prints in English (see the note in tr.js). */
    _game: {
      labels: {
        avail: ['available'], unavail: ['unavailable'], resp: ['responding'], c6: ['code 6'], stolen: ['stolen vehicles'],
        msgs: ['messages'], myunit: ['my unit'], incidents: ['incidents'], bolo: ['bolo'], units: ['units']
      },
      types: { command: ['komuta kademesi', 'command staff', 'command'], supervisor: ['supervisor'], patrol: ['patrol'], specialized: ['specialized'] },
      status: { avail: ['available'], unavail: ['unavailable'], enroute: ['responding', 'en route'], backup: ['en route to backup'], tac: ['tac'] },
      buttons: { 'st.tac': ['tac'], 'st.backup': ['en route to backup'] },
      commands: {
        'cmd.leave': { type: ['leave', 'leave callsign', 'leave call sign'], btn: ['leave callsign', 'leave call sign'] },
        'cmd.clear': { type: ['clear', 'clear callsign', 'clear call sign'], btn: ['clear callsign', 'clear call sign'] }
      },
      patterns: {
        'f.share': 'share', 'f.resp': 'respond', 'f.map': 'map|waypoint|gps', 'f.close': 'close',
        'inc.desc': 'description', 'inc.loc': 'location', 'inc.prio.ph': 'select priority', 'inc.prio': 'priority', 'inc.cancel': 'cancel',
        'det.no': '(?:call|incident) (?:no|number|#)', 'det.caller': 'caller', 'det.time': 'time', 'det.status': 'status',
        'set.title': 'settings', 'set.size': 'size|scale', 'set.theme': 'theme',
        'wide': 'location|description|units|responding',
        'log.subject': 'incident', 'log.verb': 'opened|created',
        'comments.none': 'no comments', 'det.units': 'responding units',
        'badge.unavail': 'unavailable', 'badge.go': 'responding', 'badge.backup': 'backup', 'badge.code': 'code',
        'prio.high': 'high', 'prio.mid': 'medium', 'prio.low': 'low',
        'bolo.empty': 'no bolo', 'msg.all': 'all', 'msg.reply': 'reply', 'msg.send': 'send'
      }
    }
  };
})(typeof window !== 'undefined' ? window : this);
