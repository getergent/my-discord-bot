const { Client, GatewayIntentBits, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder } = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

// === НАСТРОЙКИ БЕЗОПАСНОСТИ И ID ===
const TOKEN = process.env.TOKEN; // На 100% безопасно, токен берется из настроек хостинга!
const GUILD_ID = '1404067371408293989'; // Замените на ID вашего сервера
const ADMIN_LOG_CHANNEL_ID = '1516398548738900028'; // Канал, куда прилетают анкеты на проверку

client.once('ready', async () => {
    console.log(`Бот ${client.user.tag} успешно запущен!`);
    try {
        await client.application.commands.set([]); 
        const guild = await client.guilds.fetch(GUILD_ID);
        await guild.commands.set([
            {
                name: 'ticket-setup',
                description: 'Отправить красивую панель заявок в персонал',
            }
        ]);
        console.log('Команда /ticket-setup успешно зарегистрирована!');
    } catch (error) {
        console.error('Ошибка при старте:', error);
    }
});

client.on('interactionCreate', async interaction => {
    if (!interaction.isCommand() && !interaction.isStringSelectMenu() && !interaction.isModalSubmit() && !interaction.isButton()) return;

    // 1. ОТПРАВКА ГЛАВНОЙ ПАНЕЛИ
    if (interaction.isCommand() && interaction.commandName === 'ticket-setup') {
        const ticketEmbed = new EmbedBuilder()
            .setColor('#ffb7c5')
            .setTitle('🌸 Заявка в персонал')
            .setDescription('\n**🌸 Заявки в персонал проекта!**\n│ *Лепестки сакуры несут ваши мечты в команду Sakura...*\n\nВы можете подать заявку на **MRP | Администрация**, **NR | Администрация** или **DS | Администрация**.\n\n🤠 **Не бойтесь пробовать!** Мы вас ждём!\n__________________________________\n\n✨ **Как это работает?**\n\n1. Выберите категорию в меню ниже\n2. Заполните анкету в открывшемся окне\n3. Руководство рассмотрит заявку и откроет с вами тикет\n            ');

        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('ticket_select')
            .setPlaceholder('🌸 Выбери категорию')
            .addOptions(
                new StringSelectMenuOptionBuilder().setLabel('DS | Администрация').setDescription('Заявка в администрацию Discord').setValue('ticket_ds').setEmoji('🌐'),
                new StringSelectMenuOptionBuilder().setLabel('MRP | Администрация').setDescription('Заявка в администрацию Medium RolePlay').setValue('ticket_mrp').setEmoji('🎭'),
                new StringSelectMenuOptionBuilder().setLabel('NR | Администрация').setDescription('Заявка в администрацию NoRules').setValue('ticket_nr').setEmoji('⚡')
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);
        await interaction.reply({ embeds: [ticketEmbed], components: [row] });
    }

    // 2. ОТКРЫТИЕ РАЗНЫХ АНКЕТ С РАЗНЫМИ ВОПРОСАМИ
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') {
        const selectedValue = interaction.values[0];

        if (selectedValue === 'ticket_ds') {
            const modalDS = new ModalBuilder().setCustomId('modal_ds').setTitle('Заявка: Администрация Discord');
            const ageInput = new TextInputBuilder().setCustomId('ds_age').setLabel('Ваш возраст?').setStyle(TextInputStyle.Short).setRequired(true);
            const rulesInput = new TextInputBuilder().setCustomId('ds_rules').setLabel('Оцените знание правил Discord (от 1 до 10)').setStyle(TextInputStyle.Short).setRequired(true);
            const experienceInput = new TextInputBuilder().setCustomId('ds_exp').setLabel('Где модерировали ранее?').setStyle(TextInputStyle.Paragraph).setRequired(true);
            modalDS.addComponents(new ActionRowBuilder().addComponents(ageInput), new ActionRowBuilder().addComponents(rulesInput), new ActionRowBuilder().addComponents(experienceInput));
            return await interaction.showModal(modalDS);
        }

        if (selectedValue === 'ticket_mrp') {
            const modalMRP = new ModalBuilder().setCustomId('modal_mrp').setTitle('Заявка: Medium RolePlay');
            const nicknameInput = new TextInputBuilder().setCustomId('mrp_nick').setLabel('Ваш игровой ник (Имя_Фамилия)').setStyle(TextInputStyle.Short).setPlaceholder('Пример: Ivan_Ivanov').setRequired(true);
            const ageInput = new TextInputBuilder().setCustomId('mrp_age').setLabel('Ваш реальный возраст?').setStyle(TextInputStyle.Short).setRequired(true);
            const rpInput = new TextInputBuilder().setCustomId('mrp_term').setLabel('Что такое МГ, ТК, СК?').setStyle(TextInputStyle.Paragraph).setPlaceholder('Расшифруйте термины...').setRequired(true);
            modalMRP.addComponents(new ActionRowBuilder().addComponents(nicknameInput), new ActionRowBuilder().addComponents(ageInput), new ActionRowBuilder().addComponents(rpInput));
            return await interaction.showModal(modalMRP);
        }

        if (selectedValue === 'ticket_nr') {
            const modalNR = new ModalBuilder().setCustomId('modal_nr').setTitle('Заявка: NoRules');
            const ageInput = new TextInputBuilder().setCustomId('nr_age').setLabel('Сколько вам лет?').setStyle(TextInputStyle.Short).setRequired(true);
            const timeInput = new TextInputBuilder().setCustomId('nr_time').setLabel('Сколько часов готовы уделять?').setStyle(TextInputStyle.Short).setRequired(true);
            const whyInput = new TextInputBuilder().setCustomId('nr_why').setLabel('Почему именно вы?').setStyle(TextInputStyle.Paragraph).setRequired(true);
            modalNR.addComponents(new ActionRowBuilder().addComponents(ageInput), new ActionRowBuilder().addComponents(timeInput), new ActionRowBuilder().addComponents(whyInput));
            return await interaction.showModal(modalNR);
        }
    }

    // 3. ОТПРАВКА ЗАПОЛНЕННОЙ АНКЕТЫ В КАНАЛ РУКОВОДСТВА
    if (interaction.isModalSubmit()) {
        const member = interaction.member;
        let titleText = '';
        let infoText = '';
        let channelPrefix = 'ticket';

        if (interaction.customId === 'modal_ds') {
            channelPrefix = 'ds-admin';
            titleText = '🌐 Администрация Discord';
            infoText = `**Возраст:** ${interaction.fields.getTextInputValue('ds_age')}\n**Знание правил:** ${interaction.fields.getTextInputValue('ds_rules')}/10\n**Опыт:** ${interaction.fields.getTextInputValue('ds_exp')}`;
        } else if (interaction.customId === 'modal_mrp') {
            channelPrefix = 'mrp-admin';
            titleText = '🎭 Администрация Medium RolePlay';
            infoText = `**Ник:** ${interaction.fields.getTextInputValue('mrp_nick')}\n**Возраст:** ${interaction.fields.getTextInputValue('mrp_age')}\n**Термины:** ${interaction.fields.getTextInputValue('mrp_term')}`;
        } else if (interaction.customId === 'modal_nr') {
            channelPrefix = 'nr-admin';
            titleText = '⚡ Администрация NoRules';
            infoText = `**Возраст:** ${interaction.fields.getTextInputValue('nr_age')}\n**Онлайн:** ${interaction.fields.getTextInputValue('nr_time')}\n**Почему он:** ${interaction.fields.getTextInputValue('nr_why')}`;
        }

        const adminEmbed = new EmbedBuilder()
            .setColor('#98fb98') // Салатовый цвет (новая анкета)
            .setTitle(`Новая анкета: ${titleText}`)
            .setDescription(`**Кандидат:** ${member} (ID: \`${member.id}\`)\n**Направление:** \`${channelPrefix}\`\n\n${infoText}`)
            .setTimestamp();

        // Безопасное разделение ID через слэш для кнопок модерации
        const adminRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId(`approve/${member.id}/${channelPrefix}`).setLabel('Принять (Создать тикет) ✅').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`deny/${member.id}`).setLabel('Отклонить ❌').setStyle(ButtonStyle.Danger)
        );

        try {
            const adminChannel = await interaction.guild.channels.fetch(ADMIN_LOG_CHANNEL_ID);
            await adminChannel.send({ embeds: [adminEmbed], components: [adminRow] });
            await interaction.reply({ content: '✨ Ваша анкета успешно отправлена на рассмотрение руководству! Ожидайте вердикта.', ephemeral: true });
        } catch (err) {
            console.error(err);
            await interaction.reply({ content: '❌ Ошибка отправки. Проверьте ID админ-канала в коде.', ephemeral: true });
        }
    }
                   ],
                });
    // 4. ОБРАБОТКА КНОПОК РУКОВОДСТВА (ПРИНЯТЬ / ОТКЛОНИТЬ)
    if (interaction.isButton()) {
        const customId = interaction.customId;

        // Если руководство нажало ПРИНЯТЬ -> Создается тикет-канал
        if (customId.startsWith('approve/')) {
            const parts = customId.split('/');
            const userId = parts[1];
            const channelPrefix = parts[2];
            const guild = interaction.guild;

            try {
                const targetMember = await guild.members.fetch(userId);
                
                // Создаем приватный текстовый канал
                const ticketChannel = await guild.channels.create({
                    name: `${channelPrefix}-${targetMember.user.username}`,
                    type: ChannelType.GuildText,
                    permissionOverwrites: [
                        { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] }, // Закрыто для всех
                        { id: targetMember.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }, // Доступ кандидату
                        { id: interaction.user.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] } // Доступ админу
                    ],
                });

                const closeRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('close_ticket').setLabel('Закрыть тикет 🔒').setStyle(ButtonStyle.Danger)
                );

                // Берем первый (индекс 0) Embed из отправленного руководству сообщения
                const oldEmbed = interaction.message.embeds[0];
                
                const ticketEmbed = new EmbedBuilder()
                    .setColor('#ffb7c5')
                    .setTitle('🎉 Ваша заявка допущена до этапа интервью!')
                    .setDescription(`Добро пожаловать в ваш личный тикет, ${targetMember}!\nРуководитель ${interaction.user} открыл это обращение для обсуждения вашей анкеты.\n\n${oldEmbed.description || ''}`)
                    .setTimestamp();

                await ticketChannel.send({ content: `${targetMember} | ${interaction.user}`, embeds: [ticketEmbed], components: [closeRow] });

                // Обновляем карточку в канале руководства (красим в серый и убираем кнопки)
                const updatedEmbed = EmbedBuilder.from(oldEmbed)
                    .setColor('#2f3136')
                    .setTitle(`🟢 ОДОБРЕНО (Администратор: ${interaction.user.username})`);
                
                await interaction.update({ embeds: [updatedEmbed], components: [] });

            } catch (err) {
                console.error(err);
                await interaction.reply({ content: '❌ Ошибка: пользователь покинул сервер или у бота нет прав на каналы.', ephemeral: true });
            }
        }

        // Если руководство нажало ОТКЛОНИТЬ
        if (customId.startsWith('deny/')) {
            const oldEmbed = interaction.message.embeds[0];
            
            // Красим карточку в красный цвет и убираем кнопки
            const updatedEmbed = EmbedBuilder.from(oldEmbed)
                .setColor('#ff4d4d')
                .setTitle(`🔴 ОТКЛОНЕНО (Администратор: ${interaction.user.username})`);
            
            await interaction.update({ embeds: [updatedEmbed], components: [] });
        }

        // Кнопка закрытия самого тикета
        if (customId === 'close_ticket') {
            await interaction.reply('Тикет закроется и будет удален через 5 секунд...');
            setTimeout(() => {
                interaction.channel.delete().catch(err => console.error('Не удалось удалить канал:', err));
            }, 5000);
        }
    }
}); // Конец взаимодействия взаимодействия interactionCreate

client.login(TOKEN);

