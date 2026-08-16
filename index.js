const { Client, GatewayIntentBits, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, ButtonBuilder, ButtonStyle, ChannelType, PermissionFlagsBits, ModalBuilder, TextInputBuilder, TextInputStyle, EmbedBuilder } = require('discord.js');

const client = new Client({
    intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent]
});

// !!! ЗАПОЛНИТЕ СВОИ ДАННЫЕ !!!
const TOKEN = process.env.TOKEN; 
const GUILD_ID = 'ID_ВАШЕГО_СЕРВЕРА'; 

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
    } catch (error) {
        console.error('Ошибка при запуске:', error);
    }
});

client.on('interactionCreate', async interaction => {
    // 1. Команда создания панели (Оформление в виде EMBED)
    if (interaction.isCommand() && interaction.commandName === 'ticket-setup') {
        
        // Создаем красивое встроенное сообщение (Embed)
        const ticketEmbed = new EmbedBuilder()
            .setColor('#ffb7c5') // Розовый цвет сакуры (HEX код)
            .setTitle('🌸 Заявка в персонал')
            .setDescription(`
**🌸 Заявки в персонал проекта!**
│ *Лепестки сакуры несут ваши мечты в команду Sakura...*

Вы можете подать заявку на **MRP | Администрация**, **NR | Администрация** или **DS | Администрация**.

🤠 **Не бойтесь пробовать!** Мы вас ждём!
__________________________________

✨ **Как это работает?**

1. Выберите категорию в меню ниже
2. Заполните анкету в открывшемся окне
3. Дождитесь ответа команды в личном канале заявки
            `)
            .setFooter({ 
                text: 'Sakura Staff · заявки в персонал', 
                iconURL: interaction.guild.iconURL() // Иконка вашего сервера внизу мелким шрифтом
            });

        // Создаем само выпадающее меню
        const selectMenu = new StringSelectMenuBuilder()
            .setCustomId('ticket_select')
            .setPlaceholder('🌸 Выбери категорию')
            .addOptions(
                new StringSelectMenuOptionBuilder().setLabel('DS | Администрация').setDescription('Заявка в администрацию Discord').setValue('ticket_ds').setEmoji('🌐'),
                new StringSelectMenuOptionBuilder().setLabel('MRP | Администрация').setDescription('Заявка в администрацию Medium RolePlay').setValue('ticket_mrp').setEmoji('🎭'),
                new StringSelectMenuOptionBuilder().setLabel('NR | Администрация').setDescription('Заявка в администрацию NoRules').setValue('ticket_nr').setEmoji('⚡')
            );

        const row = new ActionRowBuilder().addComponents(selectMenu);

        // Отправляем Embed вместе с меню (content убираем, отправляем через embeds)
        await interaction.reply({ embeds: [ticketEmbed], components: [row] });
    }

    // 2. Создание РАЗНЫХ модальных окон под каждую категорию
    if (interaction.isStringSelectMenu() && interaction.customId === 'ticket_select') {
        const selectedValue = interaction.values[0];

        if (selectedValue === 'ticket_ds') {
            const modalDS = new ModalBuilder().setCustomId('modal_ds').setTitle('Заявка: Администрация Discord');
            
            const ageInput = new TextInputBuilder().setCustomId('ds_age').setLabel('Ваш возраст?').setStyle(TextInputStyle.Short).setRequired(true);
            const rulesInput = new TextInputBuilder().setCustomId('ds_rules').setLabel('Оцените знание правил Discord (от 1 до 10)').setStyle(TextInputStyle.Short).setRequired(true);
            const experienceInput = new TextInputBuilder().setCustomId('ds_exp').setLabel('Где модерировали ранее?').setStyle(TextInputStyle.Paragraph).setRequired(true);

            modalDS.addComponents(
                new ActionRowBuilder().addComponents(ageInput),
                new ActionRowBuilder().addComponents(rulesInput),
                new ActionRowBuilder().addComponents(experienceInput)
            );
            return await interaction.showModal(modalDS);
        }

        if (selectedValue === 'ticket_mrp') {
            const modalMRP = new ModalBuilder().setCustomId('modal_mrp').setTitle('Заявка: Medium RolePlay');
            
            const nicknameInput = new TextInputBuilder().setCustomId('mrp_nick').setLabel('Ваш игровой ник (Имя_Фамилия)').setStyle(TextInputStyle.Short).setPlaceholder('Пример: Ivan_Ivanov').setRequired(true);
            const ageInput = new TextInputBuilder().setCustomId('mrp_age').setLabel('Ваш реальный возраст?').setStyle(TextInputStyle.Short).setRequired(true);
            const rpInput = new TextInputBuilder().setCustomId('mrp_term').setLabel('Что такое МГ, ТК, СК?').setStyle(TextInputStyle.Paragraph).setPlaceholder('Расшифруйте термины...').setRequired(true);

            modalMRP.addComponents(
                new ActionRowBuilder().addComponents(nicknameInput),
                new ActionRowBuilder().addComponents(ageInput),
                new ActionRowBuilder().addComponents(rpInput)
            );
            return await interaction.showModal(modalMRP);
        }

        if (selectedValue === 'ticket_nr') {
            const modalNR = new ModalBuilder().setCustomId('modal_nr').setTitle('Заявка: NoRules');
            
            const ageInput = new TextInputBuilder().setCustomId('nr_age').setLabel('Сколько вам лет?').setStyle(TextInputStyle.Short).setRequired(true);
            const timeInput = new TextInputBuilder().setCustomId('nr_time').setLabel('Сколько часов готовы уделять проекту?').setStyle(TextInputStyle.Short).setRequired(true);
            const whyInput = new TextInputBuilder().setCustomId('nr_why').setLabel('Почему именно вы должны занять этот пост?').setStyle(TextInputStyle.Paragraph).setRequired(true);

            modalNR.addComponents(
                new ActionRowBuilder().addComponents(ageInput),
                new ActionRowBuilder().addComponents(timeInput),
                new ActionRowBuilder().addComponents(whyInput)
            );
            return await interaction.showModal(modalNR);
        }
    }

    // 3. Сбор ответов из разных окон и создание каналов (Оформляем анкету внутри тикета тоже красиво!)
    if (interaction.isModalSubmit()) {
        const guild = interaction.guild;
        const member = interaction.member;
        let channelName = 'ticket';
        let titleText = '';
        let fields = [];

        if (interaction.customId === 'modal_ds') {
            channelName = 'ds-admin';
            titleText = '🌐 Заявка в администрацию Discord';
            fields = [
                { name: '1. Возраст:', value: interaction.fields.getTextInputValue('ds_age') },
                { name: '2. Знание правил:', value: `${interaction.fields.getTextInputValue('ds_rules')}/10` },
                { name: '3. Опыт модерации:', value: interaction.fields.getTextInputValue('ds_exp') }
            ];
        } else if (interaction.customId === 'modal_mrp') {
            channelName = 'mrp-admin';
            titleText = '🎭 Заявка в администрацию Medium RolePlay';
            fields = [
                { name: '1. Игровой ник:', value: interaction.fields.getTextInputValue('mrp_nick') },
                { name: '2. Реальный возраст:', value: interaction.fields.getTextInputValue('mrp_age') },
                { name: '3. Знание терминов:', value: interaction.fields.getTextInputValue('mrp_term') }
            ];
        } else if (interaction.customId === 'modal_nr') {
            channelName = 'nr-admin';
            titleText = '⚡ Заявка в администрацию NoRules';
            fields = [
                { name: '1. Возраст:', value: interaction.fields.getTextInputValue('nr_age') },
                { name: '2. Онлайн в день:', value: interaction.fields.getTextInputValue('nr_time') },
                { name: '3. Почему именно он:', value: interaction.fields.getTextInputValue('nr_why') }
            ];
        }

        // Создаем приватный канал
        const ticketChannel = await guild.channels.create({
            name: `${channelName}-${member.user.username}`,
            type: ChannelType.GuildText,
            permissionOverwrites: [
                { id: guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
                { id: member.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages] }
            ],
        });

        // Создаем красивый Embed с результатами анкеты внутри созданного канала тикета
        const resultEmbed = new EmbedBuilder()
            .setColor('#ffb7c5')
            .setTitle(titleText)
            .setDescription(`**Отправитель анкеты:** ${member} (ID: \`${member.id}\`)\n\nПожалуйста, ожидайте ответа администрации проекта.`)
            .addFields(fields)
            .setTimestamp(); // Добавит точное время подачи заявки

        const closeRow = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('close_ticket').setLabel('Закрыть тикет 🔒').setStyle(ButtonStyle.Danger)
        );

        // Отправляем анкету в виде Embed
        await ticketChannel.send({ embeds: [resultEmbed], components: [closeRow] });
        await interaction.reply({ content: `Ваша анкета успешно отправлена! Перейдите в канал: ${ticketChannel}`, ephemeral: true });
    }

    // 4. Логика удаления тикета
    if (interaction.isButton() && interaction.customId === 'close_ticket') {
        await interaction.reply('Тикет будет удален через 5 секунд...');
        setTimeout(() => interaction.channel.delete(), 5000);
    }
});

client.login(TOKEN);

