/* 找與選平台：搜尋、找不到、篩選、篩選後、第一次按「去聽」、換平台、搜尋專輯。
   唱片牆是 shelf.js 畫的；這裡只在它畫完之後（painted）把「找到幾張、標字、選了什麼」補上去。 */
(function (H) {
  'use strict';
  const { $, $$, esc, px, state: S, wide, GENRE, TIER, CELL, NAMES, SRC, DEC, APPS } = H;
  const EXTRA = [      // 搜尋專輯那一頁用的幾張真唱片：名字、年份、評分照卡池，封面是公開的圖床網址
    ["大貫妙子","Sunshower",1977,"pop,soul","5,2,1","rare","lift",[56.1,25.4,93.1],"https://is1-ssl.mzstatic.com/image/thumb/Music125/v4/9c/3b/43/9c3b4304-fbbc-9967-ba5f-6fa9d7e4b30a/CRCPX-20462-WW.jpg","#d5d7d7","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/6c/61/1a/6c611adc-445e-2bfd-02da-66d17deaf399/mzaf_14234753331663801238.plus.aac.p.m4a","https://music.apple.com/tw/album/sunshower/1481223997","https://open.spotify.com/album/1tirkouCp0ofWI1IADUvy2","",""],
    ["大貫妙子","Mignonne",1978,"pop,soul","4,2,1","common","calm",[29.2,17.1,76.4],"https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/83/9c/45/839c451c-4a4c-45f1-2bc8-1f5e41800434/4560427466828.jpg","#fcf4ec","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/91/75/98/91759877-e0cf-5d14-a306-bd681bed559b/mzaf_7948561413956781701.plus.aac.p.m4a","https://music.apple.com/tw/album/mignonne-mastered-by-bernie-grundman/1597423751","https://open.spotify.com/album/0Y4RPWAZZui6gUL1kwgND6","",""],
    ["大貫妙子","Romantique",1980,"pop","4,3,2","rare","calm",[38.3,19.1,49.5],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/91/01/0c/91010c7e-ca03-6b13-9133-59255087b7cc/4560427466835.jpg","#eee6cf","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/0e/c3/11/0ec3111d-494b-e059-d1da-5872451ffc6c/mzaf_7455536633595964844.plus.aac.p.m4a","https://music.apple.com/jp/album/%E8%9C%83%E6%B0%97%E6%A5%BC%E3%81%AE%E8%A1%97/1597424537","https://open.spotify.com/album/2iTBeZDMkRpegOcicZ12Bl","",""],
    ["草東沒有派對 No Party For Cao Dong","醜奴兒",2016,"rock","5,2,2","hall","charge",[91.6,91.6,8.4],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/9a/24/eb/9a24ebaf-836f-af51-baa9-23536fca8319/197188392437.jpg","#000000","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/f1/12/f3/f112f33b-4616-2955-0687-616bca170c06/mzaf_9154553230676686911.plus.aac.p.m4a","https://music.apple.com/tw/album/%E9%86%9C/1676735354","https://open.spotify.com/album/2Qfn3LNC6qhxgpyPjBQFJh","",""],
    ["草東沒有派對 No Party For Cao Dong","瓦合",2023,"rock","4,3,3","uncommon","charge",[64.8,94.5,5.2],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b0/f9/38/b0f9387d-f9cb-a50f-e17b-7b2f594f49ae/197188439798.jpg","#333333","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/bf/92/50/bf925060-c312-68d4-9eed-50975308dfbf/mzaf_18045033365478587916.plus.aac.p.m4a","https://music.apple.com/tw/album/%E4%BD%86/1679883738","https://open.spotify.com/album/4jG9BnjtTMttg9E3sfg1B8","",""],
    ["Björk","Björk",1977,"folk,pop","2,4,1","common","calm",[36.2,8.5,91.5],"https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/7f/b0/6e/7fb06eee-ad5b-2071-4497-7dda15e1fd50/075596278768.jpg","#ffffff","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/0c/4a/cd/0c4acd6f-f9df-c98c-9582-ed724c677fee/mzaf_5156291859586168545.plus.aac.p.m4a","https://music.apple.com/us/album/bj%C3%B6rks-greatest-hits/262483556","","",""],
    ["Björk","Gling-Gló",1990,"jazz","3,3,1","common","calm",[30.8,3.2,70.3],"https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/52/53/55/525355d3-5729-705f-ea59-7b58daf092c3/5690351112405_Cover.jpg","#c7ba86","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview112/v4/dc/af/8a/dcaf8ad1-6929-6f31-c216-5c0bdb041644/mzaf_4900291703581644829.plus.aac.p.m4a","https://music.apple.com/tw/album/gling-gl%C3%B3/1621894165","https://open.spotify.com/album/4wurP9wwl9yxkETucs0khh","",""],
    ["Björk","Post",1995,"rock,electronic","5,1,2","uncommon","lift",[58.5,55,51.8],"https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/69/62/1c/69621c9a-514f-00cf-1de6-6e49f004fb28/075596174060.jpg","#ab4959","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c2/18/4b/c2184b60-2c7b-ab0a-0916-b288881e2bb2/mzaf_930705679853655559.plus.aac.p.m4a","https://music.apple.com/tw/album/post/1726661078","https://open.spotify.com/album/3p7WXDBxhC5KS9IFXnwae7","https://bjork.bandcamp.com/album/post",""],
    ["Björk","Vespertine",2001,"electronic,pop","5,1,3","epic","calm",[4.2,8.5,46.8],"https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/32/d6/28/32d62861-0e24-2111-d3ed-3b54f23083d5/081227607265.jpg","#969696","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/76/8d/50/768d5050-196a-5db8-562c-1131b366adf4/mzaf_15698919333538179265.plus.aac.p.m4a","https://music.apple.com/tw/album/vespertine/1726654492","https://open.spotify.com/album/6lvdeIatJU3wMeQgbzEZKf","https://bjork.bandcamp.com/album/vespertine",""],
    ["Björk","Vulnicura",2015,"electronic,pop","4,2,3","uncommon","decay",[13.6,68.5,19.3],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/b6/eb/ab/b6ebabd8-9ad6-f3f7-e12d-2121daa10b8d/3614590872625.png","#dfdeaa","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/87/b5/73/87b573da-3252-cf65-7492-c0f71fb463a5/mzaf_5058471481729498782.plus.aac.p.m4a","https://music.apple.com/tw/album/vulnicura/1726641911","https://open.spotify.com/album/6sJTyQHzjefi0GgknYCgBf","https://bjork.bandcamp.com/album/vulnicura",""],
    ["Björk","Utopia",2017,"electronic,pop","3,2,3","rare","calm",[5.5,5.6,61.6],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/f7/d9/15/f7d91513-a66b-bcf8-4c62-ed6b4c66612d/5016958088064.png","#031536","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/cb/b1/27/cbb127d6-a355-3725-abdc-847fdf8bca25/mzaf_3562773892021874329.plus.aac.p.m4a","https://music.apple.com/tw/album/utopia/1726631069","https://open.spotify.com/album/0lCGnNzATPLJ0esTn8FrNs","https://bjork.bandcamp.com/album/utopia",""],
    ["Fishmans","Uchu Nippon Setagaya",1997,"pop,rock","4,3,2","rare","languid",[26.3,78.3,62.4],"https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/c2/07/3e/c2073eb3-3d9f-ea83-cd4f-e6e475ffaa74/00602567908708.rgb.jpg","#3083a3","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/1a/0b/9e/1a0b9ee4-6238-5d7b-4750-b4b3260600db/mzaf_4075673293858376094.plus.aac.p.m4a","https://music.apple.com/tw/album/uchu-nippon-setagaya/1417096546","https://open.spotify.com/album/0hUfv1cSXNaBZ6dHKGluEy","",""],
    ["Fishmans","98.12.28 Otokotachi no Wakare",1999,"pop,rock","5,3,3","epic","languid",[28.5,80.9,64.4],"https://is1-ssl.mzstatic.com/image/thumb/Music128/v4/b7/e7/59/b7e75910-79d1-dcdb-eb65-b3e39e401cb8/00602567912118.rgb.jpg","#9e452c","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/be/75/33/be7533cd-9ef7-0b35-3fee-2dc43c6b5951/mzaf_119586794484981587.plus.aac.p.m4a","https://music.apple.com/tw/album/98-12-28-otokotachino-wakare-live/1416934392","https://open.spotify.com/album/5K4YFkTizFoMOyN5Khfp7G","",""],
    ["Nick Drake","Five Leaves Left",1969,"folk,rock","5,2,2","uncommon","calm",[6.6,2.5,37.2],"https://i.scdn.co/image/ab67616dbd158c797b1026005c2917bc","#2b8743","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a2/f3/3b/a2f33bea-3a84-682a-4eff-1b05fd3a7fba/mzaf_7777963548733961922.plus.aac.p.m4a","https://music.apple.com/tw/album/five-leaves-left-remastered/1440656068","https://open.spotify.com/album/7IpcJbVxLLEfW0KXB7ndE2","",""],
    ["Portishead","Third",2008,"electronic","5,2,3","epic","charge",[54.9,96.4,1.4],"https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/a3/78/f5/a378f5c8-f3ee-d26d-3181-6cfe160c921b/08UMGIM06817.rgb.jpg","#045161","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/ca/1e/32/ca1e321a-be8e-47ce-20a4-4fce22baa6fd/mzaf_13824404879758761050.plus.aac.p.m4a","https://music.apple.com/tw/album/third/1585215704","https://open.spotify.com/album/18JyZd2XLdT2rmekw6EwoS","",""],
    ["Radiohead","The Bends",1994,"rock","5,1,1","rare","charge",[54.9,77,29.2],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/1b/a9/5c/1ba95cac-b245-d386-63fb-6b857aa9dce8/634904078065.png","#c66e51","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/ed/66/82/ed668207-783b-75e1-cc15-0427b494d2b2/mzaf_7855544704419690860.plus.aac.p.m4a","https://music.apple.com/tw/album/the-bends/1097862703","https://open.spotify.com/album/35UJLpClj5EDrhpNIi4DFg","https://radiohead.bandcamp.com/album/the-bends",""],
    ["Radiohead","Kid A",2000,"rock,electronic","5,1,3","epic","decay",[20,62.7,3.8],"https://i.scdn.co/image/ab67616d6c7112082b63beefffe40151","#a5adb0","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c5/eb/e3/c5ebe37f-2f48-0daf-dfe3-2a138386925d/mzaf_12219830978364632777.plus.aac.p.m4a","https://music.apple.com/tw/album/kid-a/1097862870","https://open.spotify.com/album/6GjwtEZcfenmOf6l18N7T7","",""],
    ["Radiohead","Amnesiac",2001,"rock,electronic","4,1,3","uncommon","decay",[20.5,65,5.7],"https://is1-ssl.mzstatic.com/image/thumb/Music122/v4/43/d8/ec/43d8ec17-0e96-dba9-21d9-4cdf9d98f2bf/634904078362.png","#d92325","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/24/92/57/249257d8-474b-3ca6-962e-67516e077d1a/mzaf_18421003574051287832.plus.aac.p.m4a","https://music.apple.com/tw/album/amnesiac/1097864180","https://open.spotify.com/album/1HrMmB5useeZ0F5lHrMvl0","https://radiohead.bandcamp.com/album/amnesiac",""],
    ["Radiohead","In Rainbows",2007,"rock,electronic","5,1,1","rare","calm",[39.8,48.7,53.9],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/dd/50/c7/dd50c790-99ac-d3d0-5ab8-e3891fb8fd52/634904032463.png","#dc9341","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/a5/79/90/a579906e-5bc2-24a8-43b6-81d2a042eb18/mzaf_14665977354765177718.plus.aac.p.m4a","https://music.apple.com/tw/album/in-rainbows/1109714933","https://open.spotify.com/album/5vkqYmiPBYLaalcmjujWxK","https://radiohead.bandcamp.com/album/in-rainbows",""],
    ["Radiohead","The King of Limbs",2011,"rock,electronic","3,2,3","rare","decay",[43.3,76.4,14.8],"https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/af/b6/7b/afb67b4e-6cf8-10b3-31f1-1389e301166d/634904078768.png","#75553b","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/7c/49/0e/7c490e04-8770-83fc-60d8-14061f00b1ab/mzaf_15166475566276547436.plus.aac.p.m4a","https://music.apple.com/tw/album/the-king-of-limbs/1109714965","https://open.spotify.com/album/3P17levwUPzmFfLYdAK3A7","https://radiohead.bandcamp.com/album/the-king-of-limbs",""],
    ["Radiohead","A Moon Shaped Pool",2016,"rock,electronic","4,1,2","rare","still",[6.4,37.3,22.6],"https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/b7/f2/5d/b7f25d91-4320-47c8-146a-6f84d5bc7e78/cover.jpg","#fbfbfc","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/89/ad/1f/89ad1f5b-29ba-313c-9f73-80a69dc17b0a/mzaf_7650470243994009883.plus.aac.p.m4a","https://music.apple.com/tw/album/a-moon-shaped-pool/1111577743","https://open.spotify.com/album/2ix8vWvvSp2Yo7rKMiWpkg","https://radiohead.bandcamp.com/album/a-moon-shaped-pool",""],
    ["The Beatles","Beatles for Sale",1964,"rock,pop","4,1,1","common","lift",[53.6,16.7,63.9],"https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/79/2c/10/792c1019-387f-e819-ac8f-bc989f20a970/00602567725190.rgb.jpg","#cda761","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/1e/a6/58/1ea658e2-fb1f-5bec-16b8-2cab84ab57cb/mzaf_13102123510794469019.plus.aac.p.m4a","https://music.apple.com/tw/album/beatles-for-sale/1441165005","https://open.spotify.com/album/1vANZV20H5B4Fk6yf7Ot9a","",""],
    ["The Beatles","Revolver",1966,"rock,pop","5,1,2","uncommon","lift",[55.8,40.5,64.3],"https://i.scdn.co/image/ab67616d28b8b9b46428896e6491e97a","#ffffff","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/99/09/83/99098388-9516-8d3b-df47-594bf758d1c2/mzaf_1133000424273343422.plus.aac.p.m4a","https://music.apple.com/tw/album/revolver/1441164670","https://open.spotify.com/album/3PRoXYsngSwjEQWR5PsHWR","",""],
    ["The Beatles","Sgt. Pepper's Lonely Hearts Club Band",1967,"rock,pop","5,1,2","uncommon","lift",[48.6,38.1,88.7],"https://i.scdn.co/image/ab67616d34ef8f7d06cf2fc2146f420a","#88c9e0","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/2b/59/67/2b5967b0-a5ee-bf1c-2898-180985b27caa/mzaf_2648972463908296657.plus.aac.p.m4a","https://music.apple.com/tw/album/sgt-peppers-lonely-hearts-club-band/1441164604","https://open.spotify.com/album/6QaVfG1pHYl1z15ZxkvVDW","",""],
    ["The Beatles","The Beatles",1968,"rock,pop","5,1,2","uncommon","lift",[55.7,48.2,57.7],"https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/fa/5b/89/fa5b898d-bad6-e053-4195-260e5c74f2bb/00602567725466.rgb.jpg","#ffffff","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/c5/fa/91/c5fa91c3-1011-497e-c520-4927a9869a3a/mzaf_8651123415632511557.plus.aac.p.m4a","https://music.apple.com/tw/album/the-beatles-white-album-super-deluxe-edition-2018/1436905161","https://open.spotify.com/album/1WMVvswNzB9i2UMh9svso5","",""],
    ["The Beatles","Abbey Road",1969,"rock,pop","5,1,1","hall","lift",[55.1,43.5,81.1],"https://i.scdn.co/image/ab67616ddc30583ba717007b00cceb25","#b9d9e2","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/cd/7d/83/cd7d834f-34bf-7be0-1647-0fb0920d25a7/mzaf_5281747653026802926.plus.aac.p.m4a","https://music.apple.com/tw/album/abbey-road-remastered/1441164426","https://open.spotify.com/album/0ETFjACtuP2ADo6LFhL6HN","",""],
    ["坂本龍一","Thousand Knives",1978,"classical,electronic","4,3,2","rare","crisp",[63.7,32.8,29.1],"https://is1-ssl.mzstatic.com/image/thumb/Music49/v4/46/0e/9c/460e9c22-b922-0f11-7f5a-5e2cc30066a0/COGQ-87.jpg","#a1987b","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/72/51/ec/7251ecff-d5e1-e2ae-b510-3f071600a48c/mzaf_16277518263040756659.plus.aac.p.m4a","https://music.apple.com/tw/album/thousand-knives-2016-re-mastered/1073920937","https://open.spotify.com/album/0EwjDAYbgBNtS3zY7uPCh7","",""],
    ["坂本龍一","B-2 Unit",1980,"classical,electronic","5,3,4","legendary","charge",[64.5,79,4.2],"https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/7a/c4/a2/7ac4a2a5-8e0e-27f0-7393-c7c1b8d8097a/886447941485.jpg","#fffffb","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview125/v4/0d/98/cf/0d98cf65-b08e-62b3-ec27-f25b63c97ec1/mzaf_4904588912534878143.plus.aac.p.m4a","","https://open.spotify.com/album/4YR25C97afN2M0zeHVbelI","",""],
    ["坂本龍一","1996",1996,"classical,electronic","3,2,1","common","still",[4.9,3,33.6],"https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/7b/a2/ce/7ba2ce4d-a220-9715-7704-b11efff6a1be/881036000000_cover.jpg","#212322","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/63/17/3a/63173a81-6a6f-ba01-b8cd-79e175d85aad/mzaf_10811865013596982214.plus.aac.p.m4a","https://music.apple.com/tw/album/1996/1544572985","https://open.spotify.com/album/39iOsfOrW1UpE3dbdFPl0F","",""],
    ["大滝詠一","NIAGARA MOON",1975,"pop,rock","4,3,2","rare","lift",[72,32.1,93],"https://is1-ssl.mzstatic.com/image/thumb/Music124/v4/66/44/f7/6644f7d8-0e32-7b84-163d-ce4ed12bfabe/4988009083063.jpg","#eee782","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview124/v4/8f/20/b1/8f20b180-de82-49da-0053-2f71751ad56e/mzaf_150557506555082414.plus.aac.p.m4a","https://music.apple.com/us/album/niagara-moon/1537522328","https://open.spotify.com/album/4zYpbXVlGgpmRO4rxP7xUG","",""],
    ["大滝詠一","ナイアガラ・カレンダー",1977,"pop,rock","4,3,2","rare","lift",[49.2,29.6,87.1],"https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/cd/30/4f/cd304fdf-43e0-1f3d-ac0f-50972f8173c1/4988009092720.jpg","#a4463d","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview124/v4/41/15/ae/4115ae35-4ec8-0666-c8e4-5bbb218dcf21/mzaf_14133860010384805013.plus.aac.p.m4a","","https://open.spotify.com/album/3lZ7WpI3SX1QzxoZTBLMNS","",""],
    ["溫蒂漫步 Wendy Wander","Midnight Blue",2023,"pop,rock","3,3,1","common","lift",[58.9,59.1,63.9],"https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/7f/77/d9/7f77d9fa-c228-0193-2130-0766bb8257dd/4711232864891.png","#2745b3","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/d8/40/18/d84018ff-41dc-a035-8212-9e8b9dce3822/mzaf_14093289479488396791.plus.aac.p.m4a","https://music.apple.com/tw/album/midnight-blue/1814210476","https://open.spotify.com/album/26WsyZ540F0rmbGsjEQqMo","",""],
    ["細野晴臣","Hosono House",1973,"electronic,rock","5,2,2","uncommon","calm",[30.6,17.1,91.4],"https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/f7/7e/8c/f77e8cce-47c1-dc05-506f-f85c983a6ee5/4571640294075_cover.jpg","#e6e3d6","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview211/v4/86/1a/79/861a7940-dccb-34b2-58e3-9a4a626650d2/mzaf_9289437996994212353.plus.aac.p.m4a","https://music.apple.com/tw/album/hosono-house-covers/1775299152","https://open.spotify.com/album/4NU1Wi1CUd416Al7wUucJy","",""],
    ["細野晴臣","Philharmony",1982,"electronic,rock","4,3,3","uncommon","lift",[63.6,31.5,43.1],"https://is1-ssl.mzstatic.com/image/thumb/Music123/v4/38/df/55/38df55b2-8929-b2f3-0b73-15239b92b0e5/886447763049.jpg","#bbd6c7","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/8a/c9/b4/8ac9b4e7-5819-18c7-a4b7-87a4150e27c1/mzaf_795729681707322917.plus.aac.p.m4a","https://music.apple.com/tw/album/philharmony/1464659995","https://open.spotify.com/album/3WFwWemOagEeB7XdtveFLe","",""],
    ["落日飛車 Sunset Rollercoaster","Bossa Nova",2011,"rock,pop","3,2,2","common","languid",[35.9,65.7,63.9],"https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/4b/f8/51/4bf851b1-9f43-3e9a-bd14-7f91a931e8af/5021732418685.jpg","#513d37","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/49/dd/1f/49dd1f96-559e-5bd0-7754-828508862221/mzaf_3050180629041472990.plus.aac.p.m4a","https://music.apple.com/tw/album/bossa-nova/1753221921","https://open.spotify.com/album/6LGPpamZa9qHgW53SHdASL","https://sunset-rollercoaster.bandcamp.com/album/bossa-nova",""],
    ["落日飛車 Sunset Rollercoaster","Jinji Kikko",2016,"rock,pop","4,2,1","common","languid",[39.8,73.5,96.7],"https://is1-ssl.mzstatic.com/image/thumb/Music221/v4/11/d8/2a/11d82a9a-af9c-4aba-3f3d-f2443cb7f8c8/5021732418715.jpg","#526fb6","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/af/61/31/af61312d-e5d8-9885-11e5-f9fabab6a894/mzaf_5761505061943548664.plus.aac.p.m4a","https://music.apple.com/tw/album/my-jinji/1753222324","https://open.spotify.com/album/24eFuwfHPWbuRMrMevqe0Q","https://sunset-rollercoaster.bandcamp.com/album/jinji-kikko-ep",""],
    ["陳綺貞 Cheer Chen","讓我想一想",1998,"folk,pop","5,2,1","hall","calm",[19.7,2.6,70.9],"https://is1-ssl.mzstatic.com/image/thumb/Music115/v4/f6/9a/b6/f69ab634-a5cc-8e1f-9548-3185f42549aa/dj.mgpysrjj.jpg","#5e3b2d","https://audio-ssl.itunes.apple.com/itunes-assets/AudioPreview221/v4/76/e5/7b/76e57bc2-2388-6d04-023c-d8bee8ff114e/mzaf_5502707426315477621.plus.aac.p.m4a","https://music.apple.com/tw/album/%E8%AE%93%E6%88%91%E6%83%B3%E4%B8%80%E6%83%B3/152235788","https://open.spotify.com/album/2BqHBWrIGhOqD5Au0HglnF","",""],
  ];
  const roomy = matchMedia('(min-width: 1180px)');
  px.add('cam', '...kkkk....|kkkk..kkkkk|k.........k|k...kkk..gk|k..k...k..k|k..k...k..k|k..k...k..k|k...kkk...k|kkkkkkkkkkk');

  // ── 篩選有哪幾類。心情兩欄：左邊暖、右邊冷，由上往下越來越躁 ──
  const FACE = {
    dec: { name: '年代', by: x => String(H.decOf(x)), keys: Object.keys(DEC), say: k => DEC[k], any: '不限年代' },
    cell: { name: '心情', by: x => x.cell, keys: ['calm', 'still', 'languid', 'decay', 'lift', 'crisp', 'boil', 'charge'], say: k => NAMES[k], any: '不限心情' },
    src: { name: '怎麼來的', by: x => x.source, get keys() { return Object.keys(SRC); }, say: k => SRC[k][0], any: '不管怎麼來的' },
    tier: { name: '等級', by: x => x.tier, keys: Object.keys(TIER), say: k => TIER[k], any: '不限等級' },
  };
  const lamp = (k, on) => `<i class="f-lp${on ? ' on' : ''}" style="--c:${CELL[k]}"></i>`;
  // 現在選了什麼：[類, 鍵, 名字]
  const chosen = () => [...Object.entries(FACE).flatMap(([g, f]) => f.keys.filter(k => S[g].has(k)).map(k => [g, k, f.say(k)])), ...(S.shop ? [['shop', '1', '店裡有的']] : [])];
  const flip = (g, k) => { if (g === 'shop') S.shop = !S.shop; else if (g === 'list') S.list = ''; else S[g].has(k) ? S[g].delete(k) : S[g].add(k); };
  const wipe = () => { Object.keys(FACE).forEach(g => S[g].clear()); S.shop = false; };
  const shelfEl = () => $('.v-shelf');

  // ── 標出符合的字：比對前會拿掉空白、標點、附加符號，所以先記每個字原本在哪裡 ──
  function spots(x, qs) {
    const a = [...x.artist], t = [...x.artist, ...x.album], m = new Set(), out = { artist: [], album: [] };
    [].concat(qs).forEach(q => {
      const k = H.norm(q), key = k || q; let s = ''; const at = []; t.forEach((c, i) => { for (const d of k ? H.norm(c) : c) { s += d; for (let j = 0; j < d.length; j++) at.push(i); } });
      for (let i = s.indexOf(key); key && i >= 0; i = s.indexOf(key, i + key.length)) for (let j = at[i]; j <= at[i + key.length - 1]; j++) m.add(j);
    });
    [...m].sort((i, j) => i - j).forEach(i => { const g = i < a.length ? out.artist : out.album, v = i < a.length ? i : i - a.length, l = g[g.length - 1]; if (l && l[1] === v - 1) l[1] = v; else g.push([v, v]); });
    return out;
  }
  const lit = (str, r) => { const t = [...str]; let o = '', p = 0; r.forEach(([b, e]) => { o += esc(t.slice(p, b).join('')) + `<mark class="f-m">${esc(t.slice(b, e + 1).join(''))}</mark>`; p = e + 1; }); return o + esc(t.slice(p).join('')); };
  const paint = (el, str, r) => { if (!el || !r.length) return; const n = [...el.childNodes].find(c => c.nodeType === 3 && c.data === str); if (!n) return; const t = document.createElement('template'); t.innerHTML = lit(str, r); n.replaceWith(t.content); };
  function markUp(box, q) {
    $$('[data-id]', box).forEach(el => {
      const x = find(el.dataset.id); if (!x) return; const r = spots(x, q);
      paint($('.lp-by > span', el), x.artist, r.artist); paint($('.lr-ar', el), x.artist, r.artist); paint($('.lr-c1', el), x.artist, r.artist); paint($('.lp-al', el) || $('.lr-al', el), x.album, r.album);
      if (!r.artist.length && !r.album.length && x.memo) {      // 名字沒對到，是備註裡寫過：講清楚為什麼會出現
        const o = $('.lp-obi', el); if (o && !o.firstChild) o.innerHTML = H.obi({ text: '備註有寫', no: x.no }); const l = $('.lr-ar', el); if (l) l.textContent = '備註有寫：' + x.memo;
      }
    });
  }

  // ── 工具表「篩選」那格：寫選了什麼，寫不下就寫幾項 ──
  function cellText(el) {
    const b = $('.tb-f [data-act="filter"] b', el), a = chosen(); if (!b || !a.length) return; const n = b.firstChild, f = $('.tb-f', el), full = a.map(c => c[2]).join('、');
    const wd = s => [...s].reduce((m, c) => m + (c.charCodeAt(0) > 0x2e7f ? 2 : 1), 0), fits = () => f.scrollWidth <= f.clientWidth && b.scrollWidth <= b.clientWidth && (!roomy.matches || $('.tb-q', el).clientWidth > 220);
    for (const t of [wd(full) <= 15 && full, `${a.length} 項`]) { if (!t) continue; n.data = t; if (fits()) return; }
  }

  // ── 唱片牆畫完之後 ──
  const chip = ([g, k, t]) => `<button type="button" class="f-ch" data-off="${g}" data-k="${esc(k)}" aria-label="拿掉：${esc(t)}"><span>${g === 'cell' ? lamp(k, 1) : g === 'tier' ? H.sq(k, 1) : ''}${esc(t)}${px('x', 1)}</span></button>`;
  function dress() {
    const el = shelfEl(), box = el && $('.recs', el); if (!box) return;
    cellText(el); const picks = chosen(), list = H.list();
    if (!list.length) return nothing(box);
    if (!S.q && !picks.length) return;
    const old = $('.now', box); if (!old || old.classList.contains('f-now')) return;
    const on = [...picks, ...(S.list ? [['list', '1', S.list]] : [])];
    old.outerHTML = `<div class="now f-now">${on.length ? `<div class="f-on" role="group" aria-label="現在只看">${on.map(chip).join('')}</div>` : ''}<p class="f-n" role="status"><b>找到 ${list.length} 張</b><span class="sp-w">${H.spines(list, { max: 60 })}</span><button type="button" class="lnk" data-clear>看全部 ${H.items.length} 張</button></p></div>`;
    if (S.q) {
      markUp(box, H.words(S.q)); const g = $$('section', box).pop(), n = H.want.filter(x => H.match(x, S.q)).length;
      const end = `<button type="button" class="lp-next f-end" data-act="find-out">${px('search')}<span>櫃子裡${S.view === 'list' ? '' : '<br>'}就這 ${list.length} 張。</span><span class="go"><span>去搜尋專輯找</span></span></button>`;
      if (list.length <= 48) ($('.grid', g) || g).insertAdjacentHTML('beforeend', end);
      if (n) box.insertAdjacentHTML('beforeend', wantRow(`想要清單裡也有 ${n} 張`));
    }
    H.emit('painted', $('.f-n', box));
  }

  // ── 一張都沒有：先講是被什麼擋住，每一行就是一個放寬的辦法，旁邊寫放寬以後有幾張 ──
  function nothing(box) {
    const no = $('.none', box); if (!no || no.classList.contains('f-no')) return;
    const q = S.q ? `「${esc(H.cut(S.q, 30))}」` : '', has = S.q ? H.hits() : H.items.length, sets = ['genre', 'list', 'dec', 'cell', 'src', 'tier', 'shop'].filter(g => (g === 'genre' || g === 'list' ? S[g] : g === 'shop' ? S.shop : S[g].size));
    const name = g => (g === 'genre' ? '不限曲風' : g === 'list' ? '不限清單' : g === 'shop' ? '店裡沒有的也算' : FACE[g].any);
    const ways = sets.map(g => [g, name(g), H.items.filter(x => H.pass(x, g))]).filter(w => w[2].length), out = H.btn(`去搜尋專輯找${q}`, 'data-act="find-out"', 'btn-w' + (has ? '' : ' btn-k')), want = S.q ? H.want.filter(x => H.match(x, S.q)) : [];
    const line = (g, t, a) => `<button type="button" data-free="${g}"><b>${t}</b><span class="sp-w">${H.spines(a, { max: 20 })}</span><small>${a.length} 張</small>${px('right')}</button>`;
    no.className = 'none f-no';
    if (!has) {      // 櫃子裡真的沒有
      no.innerHTML = `<div class="f-dim" aria-hidden="true">${rows(H.items, box.clientWidth)}</div><p class="f-big">櫃子裡沒有${q}。</p><p>${H.items.length} 張都翻過了。<br>少打幾個字，或換原文試試。</p>
<div class="f-btn">${out}${H.btn('看整個唱片櫃', 'data-clear', 'btn-w')}</div>${want.length ? wantRow(`想要清單裡有 ${want.length} 張`) : ''}`;
    } else {
      const one = sets.length < 2, where = S.shop || S.src.size ? '篩選以後' : esc(H.facet('q')) + '裡';      // 只有一樣東西擋住，就不必列給人選。「店裡有的裡」不像話，換個說法
      no.innerHTML = `<p class="f-big">${where}${S.q ? `沒有${q}` : '一張都沒有'}。</p>${one || !ways.length ? '' : `<p>放寬一樣就有：</p><div class="f-ways fr">${ways.map(w => line(...w)).join('')}</div>`}
<div class="f-btn">${H.btn(`${one ? name(sets[0]) : '全部放寬'}，看 ${has} 張`, 'data-loosen', 'btn-k btn-w')}${S.q ? out : ''}</div>`;
    }
  }
  const wantRow = t => `<a class="f-want" href="#want">${px('heart')}<span>${t}</span>${px('right')}</a>`;
  // 整櫃的書背，一張一條，照寬度排滿再換行；亮著的是找到的。太多張就不畫了
  const rows = (a, w) => { const L = a.length, p = L * 6 > w && (L * 4 <= w + 2 || L * 6 > w * 2) ? 4 : 6, n = Math.floor((w + 2) / p), o = []; if (L > n * 2) return ''; for (let i = 0; i < L; i += n) o.push(H.spines(a.slice(i, i + n), { max: n, pitch: p })); return o.join(''); };

  H.on('painted', b => { const el = shelfEl(); if (b && el && el.contains(b) && !b.classList.contains('f-n')) dress(); });
  addEventListener('resize', () => { const el = shelfEl(); if (el && !el.hidden) cellText(el); });
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-off],[data-free]'); if (!b) return; const d = b.dataset;
    if (d.off) { const next = b.nextElementSibling || b.previousElementSibling, k = next && `.f-ch[data-off="${next.dataset.off}"][data-k="${CSS.escape(next.dataset.k)}"]`; flip(d.off, d.k); H.emit('change'); H.toTop(); const t = (k && $(k)) || $('.v-shelf [data-act="filter"]'); if (t && !e.detail) t.focus({ preventScroll: true }); }
    else { if (d.free === 'genre' || d.free === 'list') S[d.free] = ''; else if (d.free === 'shop') S.shop = false; else S[d.free].clear(); H.emit('change'); H.toTop(); }
  });

  // ── 篩選 ──
  // 0 張的不出現。開著的時候才變成 0 張的，字拿掉、格子空著，不然底下整排往上跑，手指會按錯；下次打開連格子都不留
  let kept = new Set();
  const opt = (g, k, t, n, pre = '', post = '') => { const on = g === 'shop' ? S.shop : S[g].has(k); kept.add(g + k); return `<button type="button" class="f-o" aria-pressed="${on}" data-g="${g}" data-k="${k}"${n || on ? '' : ' disabled aria-hidden="true"'}>${pre}<b>${t}</b>${post}<small>${n || on ? n : ''}</small></button>`; };
  const box0 = `<i class="ck">${px('ok')}</i>`;
  function group(g) {
    const f = FACE[g], m = H.count(g, f.by), ks = f.keys.filter(k => m[k] || S[g].has(k) || kept.has(g + k)); if (!ks.length) return '';
    const of = g === 'dec' ? k => `<span class="sp-w">${H.spines(H.items.filter(x => f.by(x) === k && H.pass(x, g)), { max: 30, pitch: innerWidth < 374 || wide.matches ? 4 : 6 })}</span>` : () => '';
    return `<section class="f-g is-${g}">${H.secLabel(f.name)}<div class="f-t" role="group" aria-label="${f.name}">${ks.map(k => opt(g, k, (g === 'tier' ? H.sq(k, 1) : '') + f.say(k), m[k] || 0, g === 'cell' ? lamp(k, S.cell.has(k)) : box0, of(k))).join('')}</div></section>`;
  }
  function shopRow() { const n = H.items.filter(x => x.price && H.pass(x, 'shop')).length; return n || S.shop || kept.has('shop1') ? `<section class="f-g is-shop${n || S.shop ? '' : ' f-none'}"><div class="f-t">${opt('shop', '1', '店裡有的', n, box0, '<span class="price-tag">NT$</span>')}</div></section>` : ''; }
  const within = () => [S.q && `找「${esc(H.cut(S.q, 12))}」`, S.genre && GENRE[S.genre], S.list && `清單「${esc(H.cut(S.list, 12))}」`].filter(Boolean).join('、');
  function openFilter() {
    const el = shelfEl(), live = wide.matches, at = live ? (roomy.matches ? $('.tb-a', el) : $('.tb-f', el)) : null; let dirty = false; kept = new Set();
    const html = () => `<div class="f-cols"><div>${group('dec')}${shopRow()}</div><div>${group('cell')}${group('tier')}</div><div>${group('src')}</div></div>`;
    const w = within(), foot = `<div class="f-strip" aria-hidden="true">${rows(H.items, live ? 402 : innerWidth - 32)}</div>${H.btn('清掉', 'data-wipe')}${H.btn('', 'data-close data-go', 'btn-k')}`;
    const h = H.sheet({ title: `篩選${w ? `<small>只算${w}</small>` : ''}`, label: '篩選', cls: 'f-sheet', at, fit: true, html: html(), foot, onClose: () => { if (dirty && !live) H.emit('change'); if (dirty) H.toTop(); } });
    const tell = () => {
      const a = H.items.filter(x => H.pass(x)), ids = new Set(a.map(x => String(x.id))), go = $('[data-go]', h.box), n = H.nFilter();
      go.textContent = a.length ? `看 ${a.length} 張` : '一張都沒有'; go.disabled = !a.length; const c = $('[data-wipe]', h.box); c.disabled = !n;
      $$('.f-strip [data-s]', h.box).forEach(e => e.classList.toggle('off', !ids.has(e.dataset.s)));
      const b = $('.tb-f [data-act="filter"]', el); if (b && live) b.setAttribute('aria-expanded', 'true');      // 後面那排跟著重畫過，補回來
    };
    const redo = key => {      // 重畫選項，手指按的那一格留在原地
      const was = key && $(key, h.body), y = was ? was.getBoundingClientRect().top : 0; h.body.innerHTML = html(); const now = key && $(key, h.body);
      if (now) { h.body.scrollTop += now.getBoundingClientRect().top - y; now.focus({ preventScroll: true }); } dirty = true; if (live) H.emit('change'); tell();
    };
    h.box.addEventListener('click', e => {
      const o = e.target.closest('.f-o'); if (o) { flip(o.dataset.g, o.dataset.k); return redo(`.f-o[data-g="${o.dataset.g}"][data-k="${o.dataset.k}"]`); }
      if (e.target.closest('[data-wipe]')) { wipe(); redo(); const f = $('.f-o', h.body); if (f) f.focus({ preventScroll: true }); h.body.scrollTop = 0; }
    });
    h.box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key], a = $$('.f-o:enabled', h.box), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } });
    tell(); return h;
  }
  H.action('filter', () => H.go('filter'));

  // ── 去聽：第一次問平常用哪一個，記住就不再問 ──
  let asked = false;
  const KEYS = Object.keys(APPS), direct = k => H.items.filter(x => x[k]).length;
  const meter = n => { const c = Math.round(n / H.items.length * 25); return `<i class="f-bar" aria-hidden="true">${Array.from({ length: 25 }, (_, i) => `<u${i < c ? ' class="on"' : ''}></u>`).join('')}</i>`; };
  function setApp(k) { asked = true; H.setApp(k); }
  // 記住以後說一聲。很快收掉，換了頁也收掉，不跟著人走
  let bye = null;
  function told(k) {
    const msg = `以後都開 ${APPS[k]}。`, shut = H.toast(msg, { act: '換一個', ms: 4000, fn: () => H.run('app') }), mine = () => { const e = $('.tst > span'); if (e && e.textContent === msg) shut(); };
    bye = null; setTimeout(() => { bye = mine; }, 400); setTimeout(() => { if (bye === mine) bye = null; }, 4200);      // 前 400ms 是面板自己關掉那一下，不算換頁
  }
  H.on('route', () => { if (bye) bye(); bye = null; });
  function openAsk(x) {
    const line = k => { const l = H.link(x, k), t = `<b>${APPS[k]}</b><small>${l.direct ? '直接開這張' : l.other ? '這張沒有' : '用搜尋找這張'}</small>`; return l.other ? `<button type="button" class="f-a" data-pick="${k}">${t}${px('right')}</button>` : `<a class="f-a" href="${esc(l.href)}" target="_blank" rel="noopener" data-pick="${k}">${t}${px('out')}</a>`; };
    const h = H.sheet({
      title: '你平常用哪一個聽？', cls: 'f-ask', html: `<div class="f-what">${H.cover(x, 60)}<div><b>${esc(x.album)}</b><span>${esc(x.artist)}</span></div></div><div class="f-as">${KEYS.map(line).join('')}</div>`,
      foot: '<p class="read">選一次就記住，以後按「去聽」直接開。要換的話，櫃子最上面那格隨時能改。</p>',
    });
    h.box.addEventListener('click', e => { const a = e.target.closest('[data-pick]'); if (!a) return; const k = a.dataset.pick; H.stop(); h.close(); setApp(k); if (H.link(x, k).other) setTimeout(() => H.run('elsewhere', x), 240); else told(k); });      // 選 Bandcamp 又沒有這張：記住，再列出別的平台
    return h;
  }
  H.action('listen', (x, e) => { const b = e && e.target.closest('[data-listen]'); if (asked || !x || (b && b.textContent.trim().startsWith('去 '))) return false; openAsk(x); return true; });      // 鈕上已經寫明「去 Spotify 聽」的就照它寫的去，不多問
  function openApp(show) {
    const at = wide.matches ? $('.tb-f [data-act="app"]', shelfEl()) : null, N = H.items.length;
    const h = H.sheet({
      title: '平常用哪一個聽', cls: 'f-app', at, focus: show ? '' : '[aria-checked="true"]',
      html: `<div class="opts" role="radiogroup" aria-label="平常用哪一個聽">${KEYS.map(k => { const n = direct(k); return `<button type="button" role="radio" aria-checked="${k === S.app}" data-pick="${k}"><i class="rd"></i><span><b>${APPS[k]}</b>${meter(n)}<small>${n ? `${N} 張裡 ${n} 張能直接開${k === 'bandcamp' ? '，<br>其他的看別的平台' : ''}` : '每張都用搜尋開'}</small></span></button>`; }).join('')}</div>
<p class="lay-note">不能直接開的，就幫你在那裡搜尋。</p>`,
    });
    h.box.addEventListener('click', e => { const b = e.target.closest('[data-pick]'); if (!b) return; h.close(); setApp(b.dataset.pick); });
    h.box.addEventListener('keydown', e => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key], a = $$('[data-pick]', h.box), i = a.indexOf(document.activeElement); if (d && i >= 0) { e.preventDefault(); a[(i + d + a.length) % a.length].focus(); } });
    return h;
  }
  H.action('app', () => H.go('app'));

  // ── 搜尋專輯：站上原本那一頁換成像素風，每張多一顆「收進唱片櫃」 ──
  let fs = null, kind = 'all', shown = 24, word = '', fresh = true, seed = [], seedJob = null; const mine = new Set();
  H.on('route', () => { fresh = false; });
  H.on('lab', () => { fresh = true; if (mine.size) H.unadd([...mine]); mine.clear(); });
  const pool = EXTRA.map(([artist, album, year, g, st, tier, cell, pos, c, spine, preview, apple, spotify, bandcamp, desc], i) => {
    const at = n => (/mzstatic/.test(c) ? c + `/${n}x${n}bb.jpg` : c.replace('ab67616d', n > 300 ? 'ab67616d0000b273' : 'ab67616d00001e02'));
    return { id: 'f' + i, artist, album, year, genres: g.split(','), stars: st.split(',').map(Number), tier, apex: !!H.APEX[tier], cell, pos, cover: c && at(500), coverS: c && at(300), spine: spine || '#8a7a55', preview, apple, spotify, bandcamp, yt: '', price: null, desc: desc || '', note: '', key: H.norm(artist + album), lists: new Set(), memo: '' };
  });
  H.more = pool;      // 抽卡券的示範也從這裡抽
  // 整個卡池的名字有檔可讀就讀進來，打什麼都找得到；讀不到就只找得到上面那些
  const RAR = s => { const n = s[0] + s[2] + (s[1] >= 5 ? 1 : 0); return n >= 9 ? 'legendary' : n >= 8 ? 'epic' : n >= 7 ? 'uncommon' : n >= 6 ? 'rare' : 'common'; };
  const loadSeed = () => seedJob || (seedJob = fetch('/seed_cards.json').then(r => r.json()).then(a => {
    const had = new Set([...H.items, ...H.want, ...H.next, ...pool].map(x => x.key));
    a.forEach((r, i) => { const key = H.norm(r[0] + r[1]); if (had.has(key)) return; const stars = [r[2], r[3], r[4]]; seed.push({ id: 's' + i, artist: r[0], album: r[1], year: r[6], genres: r[5] || [], stars, tier: r[8] || RAR(stars), apex: !!r[8], cell: null, pos: null, cover: '', coverS: '', spine: '#8a7a55', preview: '', apple: '', spotify: '', bandcamp: '', yt: '', price: null, desc: '', note: '', key, lists: new Set(), memo: '' }); });
    if (fs && !fs.hidden && word) H.keep(results);
  }).catch(() => {}));
  function search(q) {
    const ws = H.words(q); if (!ws.length || (ws.join('').length < 2 && /^[a-z\d]$/.test(ws[0]))) return [];
    const seen = new Set(), whole = ws.join(''), A = new Map(), nm = x => { let v = A.get(x); if (!v) A.set(x, v = [H.norm(x.artist), H.norm(x.album)]); return v; };
    const rk = v => (v === whole ? 0 : v.startsWith(whole) ? 1 : v.includes(whole) ? 2 : 3), rank = x => { const [a, l] = nm(x); return Math.min(kind === 'album' ? 9 : rk(a), kind === 'artist' ? 9 : rk(l)); };
    return [...H.items, ...H.want, ...H.next, ...pool, ...seed].filter(x => {
      if (seen.has(x.key)) return false; if (kind === 'all' ? !ws.every(w => x.key.includes(w)) : !ws.every(w => nm(x)[kind === 'artist' ? 0 : 1].includes(w))) return false; seen.add(x.key); return true;
    }).sort((x, y) => !x.price - !y.price || rank(x) - rank(y) || y.stars[0] - x.stars[0] || x.year - y.year);
  }
  const find = id => H.get(id) || pool.find(x => x.id === id) || seed.find(x => x.id === id);
  const tile = (x, i) => H.card(x, { w: wide.matches ? 190 : 175, eager: i < 8, foot: H.has(x) ? `<button type="button" class="fs-had" data-see="${x.id}">${px('ok')}<span>在唱片櫃</span></button>` : `<button type="button" class="fs-in" data-in="${x.id}" aria-label="收進唱片櫃：${esc(x.album)}">${px('plus')}<span>收進唱片櫃</span></button>` })
    .replace(`data-play="${x.id}"`, `data-see="${x.id}"`).replace(/aria-label="放 30 秒：[^"]*"/, `aria-label="打開《${esc(x.album)}》"`);
  const own = a => { const n = a.filter(H.has).length; return n ? `${n} 張在唱片櫃` : ''; };
  let hits = [];
  function results() {
    const box = $('.fs-r', fs); $$('[data-kind]', fs).forEach(b => b.setAttribute('aria-pressed', b.dataset.kind === kind));
    if (!word) { hits = []; box.innerHTML = ''; return; }
    hits = search(word); const own1 = H.screens.some(s => s.id === 'add');      // 「加一張 dip 沒有的」是清單那一組做的，有載進來才給路
    if (!hits.length && kind !== 'all') {      // 只是被「專輯／藝人」擋住：講清楚，一按就看全部
      const k = kind; kind = 'all'; const n = search(word).length; kind = k; const nm = k === 'artist' ? '藝人' : '專輯名';
      if (n) { box.innerHTML = `<div class="none f-no"><p class="f-big">${nm}裡沒有「${esc(H.cut(word, 30))}」。</p><div class="f-btn">${H.btn(`不限${nm}，看 ${n} 張`, 'data-kind="all"', 'btn-k')}</div></div>`; return; }
    }
    if (!hits.length) { box.innerHTML = `<div class="none f-no"><p class="f-big">資料庫裡找不到「${esc(H.cut(word, 30))}」。</p><p>少打幾個字，或改用原文名稱再試一次。</p>${own1 ? `<div class="f-btn">${H.btn(`到 Apple Music 目錄找「${esc(H.cut(word, 14))}」`, 'data-own', 'btn-w btn-k')}</div>` : ''}</div>`; return; }
    const part = hits.slice(0, shown), rest = hits.length - part.length;
    box.innerHTML = `<p class="f-n" role="status"><b>找到 ${hits.length.toLocaleString()} 張</b><span class="sp-w">${H.spines(hits.filter(x => x.cover).slice(0, 40))}</span><span class="fs-own">${own(hits)}</span></p><div class="grid">${part.map(tile).join('')}</div>${rest ? H.btn(`再看 ${Math.min(24, rest)} 張（還有 ${rest.toLocaleString()} 張）`, 'data-more', 'btn-w') : ''}`;
    markUp(box, H.words(word)); H.emit('painted', box);
  }
  function look(q) { word = q.trim(); shown = 24; results(); const u = '#albums' + (word ? '/' + encodeURIComponent(word) : ''); if (H.here().base && H.here().base.el === fs) history.replaceState(history.state, '', u); }
  function albums(el, a) {
    loadSeed(); if (a === undefined && fresh) a = '大貫妙子';
    if (!fs) {
      fs = el; el.innerHTML = `<div class="fs"><h1 class="view-title">搜尋專輯</h1><div class="fs-t"><div class="tb-a"><label class="tb-q">${px('search')}<input type="search" enterkeyhint="search" autocomplete="off" aria-label="專輯名、藝人名或作曲家" placeholder="專輯、藝人或作曲家…"><button type="button" data-x aria-label="清掉">${px('x')}</button></label><button type="button" class="fs-cam" data-cam>${px('cam')}<span>拍封面</span></button></div>
<div class="fs-k" role="group" aria-label="找哪裡">${[['all', '全部'], ['album', '專輯'], ['artist', '藝人']].map(([k, n]) => `<button type="button" data-kind="${k}">${n}</button>`).join('')}</div></div><div class="fs-r"></div></div>`;
      const q = $('input', el); let t = 0; const go = () => { clearTimeout(t); t = setTimeout(() => look(q.value), 220); };
      q.addEventListener('input', e => { if (!e.isComposing) go(); }); q.addEventListener('compositionstart', () => clearTimeout(t)); q.addEventListener('compositionend', go); q.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { clearTimeout(t); look(q.value); q.blur(); } });
      el.addEventListener('click', e => {
        const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
        if ('x' in d) { q.value = ''; look(''); q.focus(); } else if (d.kind) { kind = d.kind; shown = 24; results(); } else if ('cam' in d) H.toast('接到站上的拍封面搜尋。'); else if ('own' in d) { H.run('add', word); const f = $('.ls-ad [data-ad="find"]:enabled'); if (f) f.click(); }      // 直接開始找，找不到才進自己填
        else if ('more' in d) { const n = shown; shown += 24; results(); const f = $$('.fs-r .lp-play', el)[n]; if (f) f.focus({ preventScroll: true }); }
        else if (d.in) take(find(d.in), b, !e.detail); else if (d.see) see(find(d.see));
      });
    }
    if (a === undefined) a = ''; $('input', el).value = a; word = a; kind = 'all'; shown = 24; results();
    if (!a && matchMedia('(hover: hover)').matches) $('input', el).focus({ preventScroll: true });
  }
  function take(x, b, byKey) {      // 收進去：側標包上封面，按鈕換成「在唱片櫃」
    if (!x || H.has(x) || !H.collect(x, 'search')) return; mine.add(x); const c = b.closest('.lp'), t = document.createElement('template'); t.innerHTML = tile(x, 0).trim(); const n = t.content.firstChild; c.replaceWith(n); markUp(n.parentNode, H.words(word)); $('.fs-own', fs).textContent = own(hits);
    if (byKey) $('.fs-had', n).focus({ preventScroll: true });
  }
  function see(x) {      // 有收的打開唱片櫃裡那張，沒收的到專輯頁
    if (!x) return; if (H.has(x)) return H.go('open/' + x.no); H.run('album', H.know(x));
  }
  H.action('find-out', () => H.go('albums' + (S.q ? '/' + encodeURIComponent(S.q) : '')));

  // ── 登記畫面 ──
  const over = o => H.screen({ over: 'shelf', ...o });
  const set = (a, sets = {}) => { Object.assign(S, a); Object.entries(sets).forEach(([g, ks]) => ks.forEach(k => S[g].add(k))); H.emit('change'); };
  over({ id: 'ask', title: '第一次按「去聽」', enter: (el, a, o) => { if (o.fresh) asked = false; openAsk(H.get(a) || H.items[0]); } });
  over({ id: 'app', title: '換平台', enter: (el, a, o) => openApp(o.fresh) });
  H.screen({ id: 'albums', tab: '', nav: 'album-search', title: '搜尋專輯：收進唱片櫃', enter: albums });
  H.screen({ id: 'albums-in', over: 'albums', title: '搜尋專輯：剛收進去', enter: (el, a, o) => { if (o.fresh) setTimeout(() => { const b = $('.fs-in', el); if (b) take(find(b.dataset.in), b); }, 300); } });
  over({ id: 'find', title: '搜尋：找到了', enter: (el, a, o) => { if (o.fresh) set({ q: a || 'blue' }); } });
  over({ id: 'blocked', title: '搜尋：被曲風和篩選擋住', enter: (el, a, o) => { if (o.fresh) set({ q: 'blue', genre: 'rock' }, { cell: ['calm'] }); } });
  over({ id: 'lost', title: '搜尋：櫃子裡沒有', enter: (el, a, o) => { if (o.fresh) set({ q: '草東' }); } });
  over({ id: 'filter', title: '篩選', enter: (el, a, o) => { if (o.fresh) set({}, { dec: ['1960', '1970'], cell: ['calm'] }); openFilter(); } });
  over({ id: 'picked', title: '篩選以後的唱片櫃', enter: (el, a, o) => { if (o.fresh) set({}, { dec: ['1970'], cell: ['calm'] }); } });
})(window.SHELF);
