/*
 * The static host answers an address the app does not know with this file, so there is no React and
 * no session here of its own: a signed-in person who followed an old link was shown the visitor
 * header, with marketing links and no way back into their account. This reads the stored session
 * and draws the signed-in header instead.
 *
 * It is a separate file, not an inline script, because the site's Content-Security-Policy allows
 * scripts from 'self' only.
 */
(function () {
  'use strict';

  var token = null;
  try {
    token = localStorage.getItem('dead2deal_access_token');
  } catch (err) {
    token = null;
  }
  if (!token) return;

  var nav = document.querySelector('header nav[aria-label="Main"]');
  var bar = document.querySelector('header .bar');
  if (!nav || !bar) return;

  var links = [
    ['/dashboard', 'Dashboard'],
    ['/inventory', 'Inventory'],
    ['/orders', 'Orders'],
    ['/marketplace', 'Marketplace']
  ];

  nav.textContent = '';
  links.forEach(function (entry) {
    var link = document.createElement('a');
    link.href = entry[0];
    link.textContent = entry[1];
    nav.appendChild(link);
  });

  var signOut = document.createElement('a');
  signOut.href = '/login';
  signOut.textContent = 'Sign out';
  signOut.addEventListener('click', function (event) {
    event.preventDefault();
    // The server has to end the session too: clearing the browser's copy leaves the token valid
    // until it expires. The page still leaves for the sign-in screen either way.
    var done = function () {
      window.location.href = '/login';
    };
    try {
      fetch('https://dead2deal-api.onrender.com/api/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: '{}',
        keepalive: true
      }).then(function () {
        try {
          localStorage.removeItem('dead2deal_access_token');
          localStorage.removeItem('dead2deal_refresh_token');
        } catch (err) { /* nothing stored */ }
        done();
      }).catch(function () {
        try {
          localStorage.removeItem('dead2deal_access_token');
          localStorage.removeItem('dead2deal_refresh_token');
        } catch (err) { /* nothing stored */ }
        done();
      });
    } catch (err) {
      done();
    }
  });
  nav.appendChild(signOut);

  // Someone already inside the app should land back in it, not on the landing page.
  var brand = bar.querySelector('a.brand');
  if (brand) brand.setAttribute('href', '/dashboard');
})();
