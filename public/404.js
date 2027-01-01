/*
 * The static host answers an address the app does not know with this file, so there is no React and
 * no session here of its own: a signed-in person who followed an old link was shown the visitor
 * header, with marketing links and no way back into their account. This reads the stored session
 * and draws the signed-in header instead.
 *
 * The account sits at the right end of the bar the way it does inside the app, with the person's
 * name and a bordered sign-out button, rather than as one more grey marketing link in the nav row.
 *
 * It is a separate file, not an inline script, because the site's Content-Security-Policy allows
 * scripts from 'self' only.
 */
(function () {
  'use strict';

  var API = 'https://dead2deal-api.onrender.com/api';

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

  function initialsFor(label) {
    var words = String(label).replace(/@.*$/, '').split(/[^A-Za-z0-9]+/).filter(Boolean);
    if (!words.length) return '';
    return (words[0].charAt(0) + (words.length > 1 ? words[1].charAt(0) : '')).toUpperCase();
  }

  var account = document.createElement('div');
  account.className = 'account';

  var who = document.createElement('span');
  who.className = 'who';

  var avatar = document.createElement('span');
  avatar.className = 'avatar';
  avatar.setAttribute('aria-hidden', 'true');

  var nameSpan = document.createElement('span');
  nameSpan.className = 'name';
  nameSpan.textContent = 'Signed in';

  who.appendChild(avatar);
  who.appendChild(nameSpan);

  var signOut = document.createElement('button');
  signOut.type = 'button';
  signOut.className = 'signout';
  signOut.textContent = 'Sign out';
  signOut.addEventListener('click', function (event) {
    event.preventDefault();
    // The server has to end the session too: clearing the browser's copy leaves the token valid
    // until it expires. The page still leaves for the sign-in screen either way.
    var done = function () {
      window.location.href = '/login';
    };
    var clear = function () {
      try {
        localStorage.removeItem('dead2deal_access_token');
        localStorage.removeItem('dead2deal_refresh_token');
      } catch (err) { /* nothing stored */ }
    };
    try {
      fetch(API + '/auth/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
        body: '{}',
        keepalive: true
      }).then(function () {
        clear();
        done();
      }).catch(function () {
        clear();
        done();
      });
    } catch (err) {
      done();
    }
  });

  account.appendChild(who);
  account.appendChild(signOut);
  bar.appendChild(account);

  // The name is the one thing this page cannot know on its own. If the call fails the header still
  // reads "Signed in" and the sign-out button still works.
  try {
    fetch(API + '/auth/me', { headers: { Authorization: 'Bearer ' + token } })
      .then(function (res) { return res.ok ? res.json() : null; })
      .then(function (body) {
        var user = body && (body.user || (body.data && body.data.user));
        if (!user) return;
        var label = user.name || user.email || '';
        if (!label) return;
        nameSpan.textContent = label;
        avatar.textContent = initialsFor(label);
      })
      .catch(function () { /* keep "Signed in" */ });
  } catch (err) { /* keep "Signed in" */ }

  // Someone already inside the app should land back in it, not on the landing page.
  var brand = bar.querySelector('a.brand');
  if (brand) brand.setAttribute('href', '/dashboard');
})();
