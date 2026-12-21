const tls = require('node:tls');
for (const host of process.argv.slice(2)) {
  await new Promise(resolve => {
    const s = tls.connect({ host, port: 443, servername: host }, () => {
      const c = s.getPeerCertificate(true);
      let cert = c; let i = 0; const out = [];
      while (cert && i < 4) { out.push((cert.subject && cert.subject.CN) + ' <- ' + (cert.issuer && cert.issuer.CN) + ' (' + (cert.issuer && cert.issuer.O) + ')'); cert = cert.issuerCertificate && cert.issuerCertificate !== cert ? cert.issuerCertificate : null; i++; }
      console.log(host, '| authorized', s.authorized, s.authorizationError || '', '|', s.getProtocol());
      for (const line of out) console.log('  ', line);
      s.end(); resolve();
    });
    s.on('error', e => { console.log(host, 'ERR', e.message); resolve(); });
  });
}