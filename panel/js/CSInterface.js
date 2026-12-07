/* Minimal Adobe CEP CSInterface wrapper */
function CSEvent(type, scope, appId, extensionId) {
  this.type = type;
  this.scope = scope || 'APPLICATION';
  this.appId = appId || '';
  this.extensionId = extensionId || '';
  this.data = '';
}

function CSInterface() {}

CSInterface.prototype.evalScript = function (script, callback) {
  if (window.__adobe_cep__) {
    window.__adobe_cep__.evalScript(script, callback || function () {});
  } else if (callback) {
    callback('');
  }
};

CSInterface.prototype.dispatchEvent = function (event) {
  if (!window.__adobe_cep__) return;
  if (typeof event.data === 'object') {
    event.data = JSON.stringify(event.data);
  }
  window.__adobe_cep__.dispatchEvent(event);
};

CSInterface.prototype.addEventListener = function (type, listener, obj) {
  if (window.__adobe_cep__) {
    window.__adobe_cep__.addEventListener(type, listener, obj);
  }
};

CSInterface.prototype.requestOpenExtension = function (extensionId, params) {
  if (window.__adobe_cep__) {
    window.__adobe_cep__.requestOpenExtension(extensionId, params || '');
  }
};

CSInterface.prototype.closeExtension = function () {
  if (window.__adobe_cep__) {
    window.__adobe_cep__.closeExtension();
  }
};

CSInterface.prototype.openURLInDefaultBrowser = function (url) {
  if (window.cep && window.cep.util) {
    return window.cep.util.openURLInDefaultBrowser(url);
  }
  window.open(url, '_blank');
};

CSInterface.prototype.setPanelFlyoutMenu = function (menu) {
  if (window.__adobe_cep__) {
    window.__adobe_cep__.invokeSync('setPanelFlyoutMenu', menu);
  }
};
