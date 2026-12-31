/* Party Pack boot. Debug: ?go=ladder|myth|dance|plot|karaoke|fivesec|feud|mlt|taboo|expert|final&teams=3 */
(function () {
  'use strict';
  const PP = window.PP, S = PP.S;
  const q = new URLSearchParams(location.search);
  if (q.get('teams')) { S.n = Math.max(2, Math.min(4, +q.get('teams'))); PP.save(); }
  const go = q.get('go');
  PP.go(S.n ? (go || 'menu') : 'setup');
})();
