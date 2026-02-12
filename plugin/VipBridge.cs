using System;
using System.Collections.Generic;
using System.Security.Cryptography;
using System.Text;
using Newtonsoft.Json;
using Oxide.Core;
using Oxide.Core.Libraries.Covalence;

namespace Oxide.Plugins
{
    [Info("VipBridge", "SeuNome", "1.0.0")]
    [Description("Consulta backend para aplicar/remover VIP automaticamente")]
    public class VipBridge : CovalencePlugin
    {
        #region Config
        private Configuration _config;

        private class Configuration
        {
            [JsonProperty("Backend Base URL")]
            public string BackendBaseUrl = "http://localhost:8080";

            [JsonProperty("Server ID")]
            public string ServerId = "alpha";

            [JsonProperty("Plugin Shared Secret")]
            public string SharedSecret = "change-me";

            [JsonProperty("VIP Permission")]
            public string VipPermission = "vip.standard";

            [JsonProperty("Check Interval Seconds")]
            public int CheckIntervalSeconds = 60;
        }

        protected override void LoadDefaultConfig() => _config = new Configuration();

        protected override void LoadConfig()
        {
            base.LoadConfig();
            _config = Config.ReadObject<Configuration>();
            if (_config == null) LoadDefaultConfig();
        }

        protected override void SaveConfig() => Config.WriteObject(_config);
        #endregion

        private void Init()
        {
            permission.RegisterPermission(_config.VipPermission, this);
            timer.Every(_config.CheckIntervalSeconds, CheckAllOnlinePlayers);
        }

        private void OnUserConnected(IPlayer player)
        {
            CheckVip(player);
        }

        private void CheckAllOnlinePlayers()
        {
            foreach (var player in players.Connected)
            {
                CheckVip(player);
            }
        }

        private void CheckVip(IPlayer player)
        {
            string steamId = player.Id;
            string path = $"/api/vip/status/{steamId}?serverId={_config.ServerId}";
            string body = string.Empty;
            string timestamp = DateTimeOffset.UtcNow.ToUnixTimeSeconds().ToString();
            string signature = BuildHmac(_config.SharedSecret, $"{timestamp}.{body}");

            var headers = new Dictionary<string, string>
            {
                ["X-Timestamp"] = timestamp,
                ["X-Signature"] = signature
            };

            webrequest.Enqueue(
                _config.BackendBaseUrl + path,
                body,
                (code, response) =>
                {
                    if (code != 200 || string.IsNullOrEmpty(response)) return;

                    var status = JsonConvert.DeserializeObject<VipStatusResponse>(response);
                    if (status == null) return;

                    if (status.hasVip)
                    {
                        if (!permission.UserHasPermission(steamId, _config.VipPermission))
                        {
                            permission.GrantUserPermission(steamId, _config.VipPermission, this);
                            player.Message($"VIP ativo até {status.expiresAt}");
                        }
                    }
                    else
                    {
                        if (permission.UserHasPermission(steamId, _config.VipPermission))
                        {
                            permission.RevokeUserPermission(steamId, _config.VipPermission);
                            player.Message("Seu VIP não está ativo neste servidor.");
                        }
                    }
                },
                this,
                Core.Libraries.RequestMethod.GET,
                headers
            );
        }

        private string BuildHmac(string secret, string payload)
        {
            using (var hmac = new HMACSHA256(Encoding.UTF8.GetBytes(secret)))
            {
                byte[] hash = hmac.ComputeHash(Encoding.UTF8.GetBytes(payload));
                return BitConverter.ToString(hash).Replace("-", "").ToLower();
            }
        }

        private class VipStatusResponse
        {
            public bool hasVip;
            public string plan;
            public string startedAt;
            public string expiresAt;
        }
    }
}
