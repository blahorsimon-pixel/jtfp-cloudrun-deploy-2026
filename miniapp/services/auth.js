/**
 * 小程序登录服务
 */
const { post } = require('../utils/request');

/**
 * 小程序登录
 * 使用 wx.login() 获取 code，然后调用后端接口换取 token
 * @returns {Promise<{token: string, user: object}>}
 */
function login() {
  return new Promise((resolve, reject) => {
    // 调用微信登录接口获取 code
    wx.login({
      success: (res) => {
        if (res.code) {
          // 调用后端接口换取 token
          post('/auth/mini/login', { code: res.code })
            .then((data) => {
              resolve({
                token: data.token,
                user: data.user || {}
              });
            })
            .catch((err) => {
              console.error('登录失败:', err);
              reject(err);
            });
        } else {
          reject({ code: 'WX_LOGIN_FAILED', message: '微信登录失败' });
        }
      },
      fail: (err) => {
        reject({ code: 'WX_LOGIN_FAILED', message: '微信登录失败', error: err });
      }
    });
  });
}

module.exports = { login };
