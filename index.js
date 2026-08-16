const { Client, GatewayIntentBits, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder } = require('discord.js');
const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });

// === НАСТРОЙКИ (Впиши свои ID в кавычки) ===
const TOKEN = process.env.TOKEN; 
const GUILD_ID = '1404067371408293989'; 
const ADMIN_LOG_CHANNEL_ID = '1516398548738900028'; 
const LEADER_ROLE_ID = '1425891057865982043'; 

client.once('ready', async () => {
    try {
        await client.application.commands.set([]); 
        const g = await client.guilds.fetch(GUILD_ID);
        await g.commands.set([{ name: 'ticket-setup', description: 'Панель заявок в персонал' }]);
        console.log(`Бот ${client.user.tag} запущен успешно!`);
    } catch (e) { console.error(e); }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isCommand() && !interaction.isStringSelectMenu() && !interaction.isModalSubmit() && !interaction.isButton()) return;

    // 1. ОТПРАВКА ГЛАВНОЙ ПАНЕЛИ
    if (interaction.isCommand() && interaction.commandName === 'ticket-setup') {
        const emb = new EmbedBuilder().setColor('#ffb7c5').setTitle('🌸 Заявка в персонал').setDescription('**🌸 Заявки в персонал проекта!**\n│ *Лепестки сакуры несут ваши мечты в команду Sakura...*\n\nВы можете подать заявку на **MRP**, **NR** или **DS**.\n__________________________________\n\n✨ **Как это работает?**\n1. Выберите категорию в меню ниже\n2. Заполните анкету в открывшемся окне\n3. Руководство рассмотрит заявку и откроет с вами тикет');
        const menu = new StringSelectMenuBuilder().setCustomId('t_select').setPlaceholder('🌸 Выбери категорию').addOptions(
            new StringSelectMenuOptionBuilder().setLabel('DS | Администрация').setDescription('Заявка в администрацию Discord').setValue('t_ds').setEmoji('🌐'),
            new StringSelectMenuOptionBuilder().setLabel('MRP | Администрация').setDescription('Заявка в администрацию Medium RolePlay').setValue('t_mrp').setEmoji('🎭'),
            new StringSelectMenuOptionBuilder().setLabel('NR | Администрация').setDescription('Заявка в администрацию NoRules').setValue('t_nr').setEmoji('⚡')
        );
        await interaction.reply({ embeds: [emb], components: [new ActionRowBuilder().addComponents(menu)] });
    }

    // 2. ОТКРЫТИЕ РАЗНЫХ АНКЕТ С РАЗНЫМИ ВОПРОСАМИ
    if (interaction.isStringSelectMenu() && interaction.customId === 't_select') {
        const val = interaction.values[0];
        if (val === 't_ds') {
            const m = new ModalBuilder().setCustomId('m_ds').setTitle('Заявка: Администрация Discord');
            m.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ds_1').setLabel('Ваш возраст?').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ds_2').setLabel('Знание правил Discord (от 1 до 10)').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('ds_3').setLabel('Где модерировали ранее?').setStyle(TextInputStyle.Paragraph).setRequired(true))
            );
            return await interaction.showModal(m);
        }
        if (val === 't_mrp') {
            const m = new ModalBuilder().setCustomId('m_mrp').setTitle('Заявка: Medium RolePlay');
            m.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('mrp_1').setLabel('Ваш игровой ник (Имя_Фамилия)').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('mrp_2').setLabel('Ваш реальный возраст?').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('mrp_3').setLabel('Что такое МГ, ТК, СК?').setStyle(TextInputStyle.Paragraph).setRequired(true))
            );
            return await interaction.showModal(m);
        }
        if (val === 't_nr') {
            const m = new ModalBuilder().setCustomId('m_nr').setTitle('Заявка: NoRules');
            m.addComponents(
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('nr_1').setLabel('Сколько вам лет?').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('nr_2').setLabel('Сколько часов готовы уделять?').setStyle(TextInputStyle.Short).setRequired(true)),
                new ActionRowBuilder().addComponents(new TextInputBuilder().setCustomId('nr_3').setLabel('Почему именно вы?').setStyle(TextInputStyle.Paragraph).setRequired(true))
            );
            return await interaction.showModal(m);
        }
    }

    // 3. СБОР ОТВЕТОВ И ОТПРАВКА РУКОВОДСТВУ
    if (interaction.isModalSubmit()) {
        const m = interaction.member;
        let title = '', info = '', pfx = 'ticket';

        if (interaction.customId === 'm_ds') {
            pfx = 'ds-admin'; title = '🌐 Администрация Discord';
            info = `**Возраст:** ${interaction.fields.getTextInputValue('ds_1')}\n**Правила:** ${interaction.fields.getTextInputValue('ds_2')}/10\n**Опыт:** ${interaction.fields.getTextInputValue('ds_3')}`;
        } else if (interaction.customId === 'm_mrp') {
            pfx = 'mrp-admin'; title = '🎭 Администрация Medium RolePlay';
            info = `**Ник:** ${interaction.fields.getTextInputValue('mrp_1')}\n**Возраст:** ${interaction.fields.getTextInputValue('mrp_2')}\n**Термины:** ${interaction.fields.getTextInputValue('mrp_3')}`;
        } else if (interaction.customId === 'm_nr') {
            pfx = 'nr-admin'; title = '⚡ Администрация NoRules';
            info = `**Возраст:** ${interaction.fields.getTextInputValue('nr_1')}\n**Онлайн:** ${interaction.fields.getTextInputValue('nr_2')}\n**Почему он:** ${interaction.fields.getTextInputValue('nr_3')}`;
        }

        const emb = new EmbedBuilder().setColor('#98fb98').setTitle(`Новая анкетка: ${title}`).setDescription(`**Кандидат:** ${m} (ID: \`${m.id}\`)\n**Направление:** \`${pfx}\`\n\n${info}`).setTimestamp();
        const rw = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`ok-${m.id}-${pfx}`).setLabel('Принять ✅').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`no-${m.id}`).setLabel('Отклонить ❌').setStyle(ButtonStyle.Danger)
        );

        const ch = await interaction.guild.channels.fetch(ADMIN_LOG_CHANNEL_ID);
        await ch.send({ embeds: [emb], components: [rw] });
        await interaction.reply({ content: '✨ Ваша анкетка успешно улетела руководству!', ephemeral: true });
    }

    // 4. КНОПКИ РУКОВОДСТВА И ЗАКРЫТИЕ ТИКЕТА
    if (interaction.isButton()) {
        const id = interaction.customId;

        if (id.startsWith('ok-')) {
            const [_, uId, pfx] = id.split('-');
            try {
                const target = await interaction.guild.members.fetch(uId);
                const ch = await interaction.guild.channels.create({
                    name: `${pfx}-${target.user.username}`,
                    type: ChannelType.GuildText,
                    permissionOverwrites: [
                        { id: interaction.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
                        { id: target.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] },
                        { id: LEADER_ROLE_ID, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
                    ]
                });

                const old = interaction.message.embeds[0];
                const tEmb = new EmbedBuilder().setColor('#ffb7c5').setTitle('🎉 Заявка допущена до интервью!').setDescription(`Добро пожаловать в тикет, ${target}!\n\n${old ? old.description : ''}`).setTimestamp();
                await ch.send({ content: `${target} <@&${LEADER_ROLE_ID}>`, embeds: [tEmb], components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('cls_t').setLabel('Закрыть тикет 🔒').setStyle(ButtonStyle.Danger))] });
                await interaction.update({ embeds: [EmbedBuilder.from(old).setColor('#2f3136').setTitle(`🟢 ОДОБРЕНО: ${interaction.user.username}`)], components: [] });
            } catch (e) { console.error(e); await interaction.reply({ content: '❌ Ошибка создания канала.', ephemeral: true }); }
        }

        if (id.startsWith('no-')) {
            const old = interaction.message.embeds[0];
            await interaction.update({ embeds: [EmbedBuilder.from(old).setColor('#ff4d4d').setTitle(`🔴 ОТКЛОНЕНО: ${interaction.user.username}`)], components: [] });
        }

        if (id === 'cls_t') {
            await interaction.reply('Тикет закроется и удалится через 5 секунд...');
            setTimeout(() => interaction.channel.delete().catch(() => {}), 5000);
        }
    }
});

client.login(TOKEN);
