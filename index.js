const express = require('express');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const app = express();
app.use(express.json());

const CONFIG = {
  WHATSAPP_GROUP_NAME: "Huachen_IT"
};

let targetGroup = null;

const client = new Client({
  authStrategy: new LocalAuth(),
  puppeteer: {
    headless: true,
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage'
    ]
  }
});

client.on('qr', (qr) => {
  console.log("👇 云端 WhatsApp 登录二维码：");
  qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
  console.log("✅ WhatsApp 云端登录成功！");
  const chats = await client.getChats();
  targetGroup = chats.find(c => c.isGroup && c.name === CONFIG.WHATSAPP_GROUP_NAME);
  console.log(targetGroup ? "✅ 已绑定群："+targetGroup.name : "❌ 未找到群");
});

app.post('/dingtalk-webhook', async (req, res) => {
  try {
    const data = req.body || {};
    const rawPhone = data.phone || "";
    const whatsappPhone = rawPhone.replace(/\D/g, "");

    const msgText = `📌 【钉钉审批通知】
发起人：${data.applicant || "未知"}
部门：${data.dept || "未知"}
表单详情：${data.form || "未知"}
审批状态：${data.status || "未知"}
审批时间：${data.time || "未知"}
联系人：${whatsappPhone ? `@${whatsappPhone}` : "无"}`;

    const mentions = [];
    if (whatsappPhone) {
      const cid = `${whatsappPhone}@c.us`;
      const contact = await client.getContactById(cid).catch(()=>null);
      if(contact) mentions.push(contact);
    }

    if(targetGroup) await targetGroup.sendMessage(msgText, { mentions });
    res.json({ errcode:0, errmsg:"ok" });
  } catch (e) {
    res.json({ errcode:0, errmsg:"ok" });
  }
});

const PORT = process.env.PORT || 2025;
app.listen(PORT, () => {
  console.log(`🚀 服务启动成功`);
});

client.initialize();