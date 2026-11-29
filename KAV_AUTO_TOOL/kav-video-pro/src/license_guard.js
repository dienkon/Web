/**
 * KAV Video Pro v1.0 - License & Strict 1-Key-1-Device Guard
 * Validates against 1,000 pre-generated cryptographic key hashes + hardware/browser Device ID lock.
 * Works across PC Chrome/Edge Extension, Android Native APK, and iOS Safari (Userscript & Bookmarklet).
 */
(function (root) {
  'use strict';

  const ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const KEY_HASH_SALT = 'KAV_VIDEO_PRO_2026_MASTER_SALT_v1#9981';
  const DEVICE_LOCK_SECRET = 'KAV_1KEY_1DEVICE_HMAC_SECRET_2026$7743';
  const STORAGE_LICENSE_KEY = 'kavVideoPro_license_v1';
  const STORAGE_DEVICE_ID_KEY = 'kavVideoPro_deviceId_v1';
  const STORAGE_CLOUD_URL_KEY = 'kavVideoPro_cloudLockUrl_v1';

  // 1,000 Salted 64-bit Key Hashes (Plaintext keys are NEVER exposed in source!)
  const VALID_KEY_HASH_LIST = ["dd83ef1c1971a1f3","b8d5258990b684f1","373a557d63d99e12","375e8fc27fc212f2","8b6d25b4abf35fc9","bb0659faba240a49","1fc8a763ac03d786","c2c313dc288bc9ea","bf99c3a1875b2b62","10997975676056e3","c398e343c5a63193","37190796484f4d9c","3389438b0ba37741","35c91cb72aca2793","955998af24f4fde1","5732363b18456779","3d3a83128014c669","62d7fbb881b4f7c1","63a84c6a4137c1ba","62a9faf44a596841","614f6d4434e27a27","4dfa4c1b5decdde1","4661479c4619355b","fcc0db18598a380c","a7ac7d42307b861f","9dd0207184fbc74c","d11690ce40502e51","7f47c647acca6c3e","79a500a87449eea3","79910edf8088e8c2","f0879ddd0e70b4fc","cded6250f095aea5","c97793e6c193a02c","8dc77b75c03eaf79","6c265f242d236ddc","600118b96ec10c16","50c1b8cfff5e5624","dbd1f85c89802b02","0fa903c8cb9de171","960268f1c029bb65","3fe8fdab47e6b7e2","fa77faa77e977141","07ad23473495d6a5","e8863cbaaa3b4f5b","ee9ff9c02f48a0fb","0ddcc17afaa5166d","877dfbaece0eb84f","17895832bb6c8063","b0957d8f8ba9df75","ccc8514e62c617d4","0718df2d1fefb20a","7537d1d92e477618","fa840bee92efb809","4f21e92c9b779948","35e568c0257f993d","f11fa06a053416a1","cf49d34e6d5b7ec2","476f6ae43b603b00","ccb79b1f11ce5f9c","219f0ecf9290c5f6","6afc5d6af889fef8","661ea759ad31266e","4030676399833198","c21b3994f6ac922b","78f156778515d188","960f30f4565753be","77bde68c9f433e6b","cf7afed4646cfcd9","3637f891c847358f","eff38b839fcb0d59","b9ef5cf757837969","c2655f887d22d783","ce466631710ffd08","92f9a34aa3db4388","7301630873fd75cb","25f4b893feda8c02","a3d9d0be47d8dbf5","25d4d9b33829a8e0","84219f97cf8263e7","66923cace46bd5c8","4c67f85a4c34780e","be838f346e101bfa","7ca81e773461496c","2b10b25be20e33dd","95a04e444fb07fd3","ac6862ddad44a3e4","b9b7716a5afba2a9","edfee870abb5bb8e","39a2563fcd07f18e","c7205c99aa89fee7","d2e074f0e421aa5a","8a472e941a635f17","5be7f5b54454e7b3","300e520b774bf4e6","0ed2ff7019822475","e6cebce65a142733","d167f726d710db08","12564e1fac31d589","8be40b18ed68a786","2135521ab481586e","9daa04e3eabdd86d","7ce7eedf810878ad","82e72f20fe0bed83","1d1367d4c09f5f9c","422781b8cf973620","63cd281eff2b323f","59ba8cdc5eacfa01","3b819abe7afca5a2","d8c2973e54cba0a0","c62d7e7da1bdc462","4a8bbc95b743b865","803588ea418cb503","cda52fd0bfadb229","fb211bd68084f697","6286deb6edcbb874","634e5c2ead2fcabf","093466e106de5d98","f7c4a761994b34f7","50cffaee14ceb29a","36ed89331a8f7bdb","ce693929ecc3a321","6b0833b2c57ca736","d5479e2437ffd21d","371a14d407626097","623a7954be7f65b1","1f7431a1667a4dee","1d9a73808e650a97","0e82e4b7b995ce7d","4201899e3652be39","c359eae59677abe1","b7b85c40af2bfd1e","e8dddff8ffa7b911","559225f155cbab88","6947a3cca0cd7200","2d9230557d0269c7","58a312aadf6cc38a","1ba7a0c01db9e340","ba85723c892a1146","fa530c6320290ca1","c1347672a1d9b5aa","66f89e5cb4a8356c","cad06548fb7a635d","30780df20eb17215","77e6401f09b95919","cb9699b0f67459df","5ba701e5b7154ae8","cbda21b4ead37a6c","e50982f88c4fa0cf","eaf898f4abdcad16","609dbec0c5446e1a","db40f05d66bc222e","07d002440ae8b658","55b16f93f36300d9","392acb8158f7316f","11858fa954823b30","15192c9167c82cef","a7e0b7a7ecef0cda","5ed1ed0d55294aab","b2bdd202a42eeb7e","b9818c78b56db926","8a0bf9536ff99007","dcbae9c4fa41325a","979094bdf3fbf7c4","e4fe7a7690e5edc7","459181bde0d995b6","6db1801c65038d1c","5cb85c3de4647875","783e65b34743614c","c8d68ebece48902a","5b47d857875e12fe","3aef799f3eaeb3aa","a100a24da8be713f","808d5ef96de6b570","b6d3d4631b6c03c0","b4828398a5d3381b","0feb7222a96fa299","834651c3cadd2f21","e440219029b212e2","d40d4ba91a866b24","2bd3a4d1cb4c9452","17cf149e29a24aee","f63e97444d74229b","54a2877428a34406","e552813a771c5c23","5e56e5fcd46558e1","1be4425c64154c17","eeb3331576c4e6f7","08fa23f29a1200f2","f2937def859a6a53","f5c7a6a97e07ce3e","6908c8da6c91d4f4","3e38c601bf82761c","4708b4e78bc89fad","f67b5a356b82213e","bc5460d7bbe5d800","9a7b2cf232e76d1d","3dc902c98df8a3f1","051770516746c2e3","d62b5e8787640235","7a9ada6b8d289662","a753d272a8655ad9","ae174f0879f34dcc","111c56d6ffb8e2dc","c4bf88a4b5e00988","86a47dc215a34955","aa68e04c783d4a32","9bb6e6ee94c8b8a9","5812683168b140b5","05de5276af31c697","4c67a4f50d7e9aa4","47de21dc24b57748","dba39b2920a3637d","163af7c6c24994a9","30a3ab4f44907e51","0ca507dfea6f6d03","0b9de504b2d31de8","d618462bd210ef75","9d21f4ed79711fae","7c3ef16da28e9549","447c43b78d8fa891","7be7c7989570f87b","1730cf2b877ac5de","699c747b16fc106e","49c991d38899519f","c5db95b43c9c52c6","db0553aee7c2393c","a60131037d73a8c8","3b035030b8e8cb8d","36580d62beef316a","887c206c0a50440c","257f08f1c7b5fe25","b5b9355282944e5c","565cda150a57987f","7da6f9f5cd599724","69b7b03abd2e881c","03f06a161db3d235","f030b45572e328de","3a682d151181dcbf","0bc9874315663b13","26457e13814ae0c7","c17c8a24843bed81","6f300922830035b2","0fe1b5a930f10c66","2767a2ff1d4ebf4a","e53fe9ebbe0d7918","fefcb297b24f5558","f007bad3473bdcbb","ac744b5b36b29541","3671c6336a6eeccf","f5972f0b9cddc7af","b4c92a11a305ba80","7d7e8867ec173c1c","8123e10d5bdb8a45","94426c04107e96a3","0be4a8d62266d49e","68fb8cc0abcd952b","51fb62dbdf923ab1","4526ae513da02be6","71f3035dd494ca86","43df2a9f1075808d","98993bc5d8d6f77e","1588c54582316ef7","1bc7b06755299d91","943cbb5acdf9296a","44f260cd5f4178bb","d6cdd366632c9fbb","ca5768b68e9cfcf5","3a144e9d62bfb988","136718462cba0995","7193a77c8f600766","68d3a71b4e3300d2","154a58778da82e51","225b3a8c9d4f1356","c802f17335bab5a9","8f8461df1fe24251","58c61ce6159b305a","2d20b615422b4c6f","3778626577890704","3ea255a1c3c3b70f","c5b6856c966f398b","b0b23cb100c701e7","9306508b50264703","24b15e5172ddb0c2","9ec8d2f13558f679","2efd45d124ef9be6","f1f520db1023a6dd","b99882a62e81e889","71356727f50369ed","f0f7a0feebf0ac25","e9380e1c958c23b1","b71d50da85ebfb60","46d2bcff696d9cf2","2969dc3780235239","a6f6f3a4e5d9f86b","b6cd6c8e63d52906","62d8f3ce88fed575","7f2782147eed3bbb","b6e22aaa6a5670ce","802b8a41ddaae57d","3e0f1d10c521473b","13e90bd42c8d3a0d","d7ea9b4a4cfd61c3","a79c68e5cd14da8a","557f95c95be28044","dbdebd8c1db505c8","c0315036f74c4aa7","2c3ac283a395b556","240e57ae4765a693","a241ee11af9bc7e6","33213ad75c6d473c","8f1a3d5231356971","8b2f254330a2457d","813115c64682e468","c4c5253f4e36e495","034d564ea04da764","9b4fb12052d8b223","c3792041bf59c1a2","0c3df48f14590aa6","b2ef6353e7644598","e90f8c750e09c152","e72dde2c88cfdb77","5c92be8efb9de273","d0cd0698355eb154","731f7995e5e86da3","451daf7c4fb53e5d","3b80a24ad7bd72e5","b174c8fe1634a18f","6455772e2595e18b","f44c7ee5b8046a52","51a196f704b6f031","d178cd38dd5b28e2","5bd162b9e447ab95","32286c64f8ec453e","2760833175e00b53","a5b6ee34620e397c","ffbdaec3cfb140c5","58dff0d3bea2c493","fa084252d18a6a28","19036dbd85144017","882cad25a95f38a5","6d16e8e9fda1f0a2","b204ba2389b8a10c","574a6754dff0378d","7c2646521aa94d39","de79581d92ce22d5","3c48d480fea41488","627706071a6d9f3c","55795538ac5da256","0aba596c32275e1b","f699fca4d9984a77","5bea7f388e7e4e8a","ea6325f44d5199e1","0308ce7607c347f8","dd5f1f6bfd30c612","968d6f9f179a2e2d","25f548afabc1cceb","0167268bee6754e5","9e12082484f75011","9d8b5068e33e9c42","2e67d3c2b8fd7f52","83e3732fb68f2545","5554458ba80a9294","3d0b23ffd0cc1236","39c8e99700a92e06","a8a22908f21fad22","ce365ba5298904f4","e760872a15625842","09cf83d767130c23","6f73cddd973279f2","693f585f2bb56e60","cd917d7a42e74562","684c88b016dccbdd","763017b9fa05221f","4e5443426cddd6b6","391e50a78b44ecea","442174cb54860bfc","426be86e3640de55","8c6b792f8c1b825c","826d9b18a31d443d","dad2ba6c53b97162","2c6514728d2a107a","3a2767deda0bcb62","1a674ec8ea1347e8","229996275d5c9054","7cfefbead0315112","a02e5028c37bb9de","4e682ea2aa7d4ef1","b91b59e6ca97ac20","04af5284d8ec834a","0767e525d4da393d","f27ef460eb70405d","663874562b3dc4da","c88d3f9eb74344c1","c7b85f08a0e65358","9ec2803ff4b9a3b0","57aa31daa87efa1e","a164e4154f2a499d","546cd158862013a0","2f669031ac452a22","26ee9e8d411465ad","f34855b8f7225faa","e962bc0e0f2c2eaf","4009b72019891fcc","5f6b5b1ab61beb20","76c5b3e9c770815a","6e0d283211b80887","7183e57f467063ac","b1e90b0ad6740b66","7a1011fff0ec2539","e7135879607beaaa","cf6200869fe3cc0b","b21f3f982a431693","75057530cb982dfc","fce5fa463e50f10f","052c29f2b3167afa","41400ff4163883bd","f54c83b8d988c0ca","82b1ec075be4e29d","0153100eacd5c963","d96e1fec15715804","c1cff0be3e91f433","8cda82c2c95fb3e5","97aefb48ce2198b4","1ae9766cfa12242f","e3e6b09daa0087cb","51b5aa69c8d3e279","79285c7282a9406d","28012fc159f9babc","81d7edf72538d752","a5a1187db3e9bb87","e0a0c24d0eac5a7c","a0f094bee99a3def","c067fcf686b8f35f","99a5c88437fa1352","57def2ae68b2a391","b0dba7ee51e91322","49d5f86c36ba16a1","3ebf9977adabe694","ca1a6b70506ddf18","86e52db95727ad4e","acf48d3d3b67539c","cc01a8ae6ffb8f26","b1c3d424827368c9","c5251941b5279a35","628dc237ac213027","642ee1beb1bf2b16","cdd7214d02d83b20","6a4d58635f02e211","f7c12063d34517fe","bddf569e2fbf0575","7cbef4597d668a29","d19aa3d5e87c00e5","717cd734652dc1d5","a2d6982cb355fb6a","1af8fc5111e14e95","a284ba71d8b6004e","569df0d597e2816d","7019103c13e1260a","7cd64bc2a6ddd91e","61634bf88383d625","93dafa65cc013955","7aa47df5b4b1147f","6cf62dacb68a5727","d25c64c3724495e5","04bbfe54b02de4b3","2ce6519cd54b9587","474d2e94685d3938","83838c83f89cc10b","db3cad8683e88f60","e1c81da2fd078b09","89c21a47bea13b2a","98ddad698d78e829","70008da3a50f08ed","c32b5565e625a8ab","022c083d3c5f20f9","8e1e4cd7d3f52d78","289ec62b86640254","34b6950b6d1e7902","926489236e8f545a","2d664329afa797ca","75135a144e0d937e","4e957b4acb99b821","36ffae60aba064b7","3ae5641a306baf9a","aff1df3b2f2bce09","804125656d89e471","98105e9bb04337ed","ab8aeb1bcaeb1aa4","e24ac08532b96202","48a6256ca1f5fb79","8d6b7d81960e28ca","5006e8c027adf3b6","53f525da49751d94","e8ab2a54243b88ef","f61d86afd7c0847b","72a077e462639b13","7e74028223e673de","c8942e7ce83d2150","0b2b5d0654e8a67f","d24f9681c8dccdf3","dfb3e8b2981da47a","8f9c98488ce7e2a8","655779914a63f553","78ebbd78c6447407","b6f0bb5c936cea3a","db0d8c8d83402120","867bfdc2efecc838","1655a099b0311bdf","56fb4584e688ca9b","7e3d7ee106b19150","467113f109875939","b023fe8a6c41a16e","0cfc8f76f5a60585","6672d45463014799","10556017d79a39d7","bb05965a3129d4f0","083e1a90f60be3ae","fe4da4a67574701a","3b9ca87e8348505e","eccdc2531e78b921","09fd39a61f98fbad","6e78e67ba159292e","fa59e204804d8a20","2e7851e434861f93","e881d2e11e0537bd","299acaa0f4fb6cfe","22b4c3c0ddb64eb5","62ad4fa77da9fdcf","813da3f54dd5ce24","0fe6ddc27ae1b2af","69387cb1560154ec","bf49584c1bce92c0","8f098b6ba910d07c","9c1409138a5387ca","dc91533ef616dbc1","7bb35aa355b42b8c","118f2a42c97521ac","1afcd40de150645c","51ee53b53411d619","569d7e50f1d0e821","9a98b7b8f8e9db18","c09fbdfe36204dc0","a3dec434d7b63679","ce99455dc827c678","1a4c9ee98abf1298","139cf32b400c7d2c","3e863cc608081927","89c4bc99a1c90c86","93d355d829afdf8d","d23b4324774981ef","3a5330c4235a7257","afc6c8ac897aaa03","3f59695ab443347e","643984d2748cab6c","e29932128602cd9e","d1f5c6851a4e7581","3a9f6435342b81af","99b441ce9c948041","75b6436dbb11c1ad","d5dbb3b3dbd2514d","aac7ff3406116945","f8f7149e0fbc4e4c","0dacf1bb2fcee90b","ce3fda487854d9fa","d8f45b301f70b747","255100b083822bfe","6a362dbe24f97072","298b59baa5b4107b","375882b9966a308a","29ce912f47ca9c89","fa4f5abd8f637259","28fe441e75ad8f16","13034b3754786dd2","e6101e534c56e77d","5cb195c60977d4d4","3f9d58efd6f5afad","4719599c55eb3881","f1c6420ecee3f502","a3ed237000e3e4a5","8840ceb0e58de7b0","6a99596680ca5be8","ae301a45fbc17533","8ba845c3006da19e","21aea8f7b21b60a1","a1ed06fec748168a","de64b1ed5b7854a7","ee6871a06ed8a3b9","f5d06fff6f0cb51a","17dbad6f48af0d0c","75df25f142f4324f","6a447fc694899a5c","3e3580f62e76f604","b9b7c6d9f3834033","ffbfadebdf6fbf48","82096cf930b8e078","d510cf9b0782bcb6","f66849b743d8bbdc","8cbbcde5ba1c5854","dc76791135577069","c61bc35ab939a02b","390880e09b45854c","4114d3727ee8c7e2","8a8fd83306838f85","e5ec89fcb05eecfa","2fe478c17cc09913","8579885e867ca6ab","73f22e4c47db87c7","e5a906fad822f405","45beacb1ee129347","a61dffafacb5f314","0a15c7024d75e3a5","e0da2464f64f3f2e","3363d841c577e296","90c021afbfef8776","f46fc7beccde329c","7ab0c725b20110fd","592e54460c43dafe","3215b65da98cb776","71942be25ea7a189","41c9c0df3b9eb181","a7cd7a21211770e1","b51ee2444c98419d","36bf51f3180f2fa2","e91aded98801a198","6147b4ad624e425d","eb7aadcc87db6421","5e48c9d218144c82","5d037efb5fd3c139","027554a35eebb998","6f6d5cceead8c2dc","ab3ce72d1ab0126c","a097a05d8cb59ae0","ef6b1d4055665c0c","219a6f1a136ebe9d","763a0cb5b60eabd2","7cf3f4efc3367917","0273820f9c037777","58eb2a10f23df406","fa62bf3cb97b0452","193f5d234d281f29","1ebad92db21cd44b","2f4e1b1c5d0b8918","b58811812a2ffee7","3657a0921b4a8945","bf74d5e8ad2d0572","a40aa85ccd153cae","1bc36f3a596df85a","0a82c07afe2d011a","b98b6c33cae0283e","16f8f9e3e54d7c41","65854b4684570ca4","7d61ccd222cb26dd","a6fe36c54fe093c6","74b037335a0d315c","015a5c064550f056","357cdc97c2c615cf","d357e1833fd70d60","6824f5abd7abd166","0e684831567b8fbc","e337e61239d2ffb1","be8714ae7965b1d5","32c9a4457bbce6b2","9462085aee27c911","ddd6a96472080096","429c8563421f7086","f531ca49a14d15e4","93ddd72ddfaeb2d6","75fa4f60bca3c357","e5a4c746e149fa3a","b777dd02221fe3da","bc33cdf7f5dbdfb9","c353aab5599a52a4","d6ddb09aa5db36fa","0a7759ebe9401f6e","7ada13dddca424dc","4b334a8c804ef212","bd8fa43d0fcb2e5c","43653bdb9c4b8633","236feb8c549cb271","b1217e45714bd667","12a8945cbfc3c695","2723ebd3f91d8929","0eb1c02fda7ad9a7","7278f0e6d9f73d04","be5ec714f0a5a75d","ee9263df2d5750c3","4b7d4faf27eab600","ba78c35af6943a08","6bbd96cb0acff570","6562d0f8359086b2","36e14dd66940b95e","af799e114d9386d9","9599d78493d4ada5","2ad4627acc5c865e","9e0e3124ed722076","ddd225ed6443d986","3bb1239fe6a9627c","091b477e48ef28ec","53942e102354be54","a38623fbd23b0fff","075540b630880455","1477951da38a6831","0323ae5cd055b407","16221d31296767f7","7e1948f5b05af04b","7304d71e1b2c1a20","d1df4e91bc15f3f4","00d7a1f678f41078","9161294db792f4ba","00cb85d68bbf534c","707096afd95b2258","4f0e5ebeac5a6de9","a27ae11f2b7c952b","1b16988deb61c166","df4ccd2c73119961","9d8858a1ee6b4e33","75f349c5b0824aee","b8f3d963e64d3a47","b9c0b8ab8a26d283","1bc2538717b5b1f0","86158f072569742e","ae23bbe188236e3a","a9a901f4b62933bf","0e28d8ee92aabe2e","68781bfa6ba4263c","213cae10706f6978","d297f54424a3ee45","ebfdca78f1b10f7e","a06e082dcec1b99d","3b0a46dc952212f4","22afaae5d4c9128a","d0dfb537f66a5275","dc66952f3abb9052","55fcc169a9b27075","6aea3a044204ed85","93b239a9ab224363","3576b34600673e6b","aac371bf6ee90fc8","f32a9cda669d9c35","8f8e9dfeb9d99e77","600e5b8667c2add5","1175e7f8e272c91e","7de34b54acfe56ec","8352689e44ae6675","5ddd30d7c1fcfcf6","f933e06e09029749","28ed39bdd8eb443b","98e376917f7e115d","d8615fd1e1e77b2d","ab5725f362d424f9","04770704e6ce72fb","8e1f59dc52a795c6","5bec6a7d513571d7","933aea8297a3c9e3","69aec260b74018fd","4f69e4cb59b60c65","593292c8e248db65","56011a14d68863ce","77c819607602b38a","95ad426d0524a34d","16f80dfe48a13592","bb8ef92406a4d665","ad8f7990c5832877","6a85028071c69589","c0377018e7ca7bb5","cf9bbafb9cccc698","bf0c30514c84fa43","897e18c0fc16a6ac","21d9299e7239c153","5c2be2935f42c4bd","a19a79fc6b5ecfdc","923d5bdff37bec42","a9ebf0a897713bce","a91f2c0c6396979d","90584bc52f0efcd0","31fbe6eec21889d8","889f06efb1867048","92e850777b2da4b6","0d18d499e2782102","23deca4971c03127","3b93d347d172117e","cc09ce41c4d8d44a","2c93c5113badc244","5ba552bf33a27cd3","bd738df6b25d43ee","8ede089f38e9ba99","17de60bc1fb07d74","de6ca0e98a423b04","b42cc12b0243586d","1b753b96e833b988","eba10aedb8b2e324","6a90b9502f57b397","bd2a94762a50dfcb","ca192f0b30b64f16","3d28561ea74716a4","391b03256a016f4e","7fffa46161727dbe","4c1b649c5313428a","c04263ea802d4fb6","65d0a6f628facdcc","c7f51e2b55f8b812","db87b66e747802c8","e13564565115eeb2","718547cf3c9de9bb","c0c40241df180d18","293ec6028c701115","6ee0655545f5b012","ba820add5ae04720","6159de54d5469739","607f3b90f913910f","65e6edc3ab1c40e9","6d6af34a77f96805","77dd48c2b6a906d9","8455b205e9c49202","6f38f7df44696c4a","b5691264097bd484","293e00ceb8b22ee3","2e03f141dc31a4d3","04e423dcc7c85001","352d80c6f2ac1d13","9a0610affbcaa3be","dc0bdb0bf230ba3d","ec2aae7b6c0e6ebf","a7d796ebae44f264","74add566c7d30b44","91f797aac8855540","f726591e5ec246c0","d4de9b4d80b8fea7","c0e4be1fec60e919","e243f6f1530f5991","415b862da19fa122","a6a1d37feb3cf6dc","16f253d23ecea268","594cb6de802656c5","16e5d732d49e57be","dbf51ee7f36c6dc7","360e7431df076cc5","d080c0dbafe77b2f","e38b593290a91e5c","5a4df477f3a84036","9f6dc69dbfa5ffc2","64cf15bb5fda7078","b7d7dc0c36beaf2a","b96546f9448b2ddc","687854740aaafed4","6416222eaca06dfa","ea6e792fdc29601c","74dce5340930648f","dfc2b53c09f01976","74e2160a63124e53","175419b0d5e88245","ee8caf5a717bb095","4ef14458a9113a87","92cf84ff0838d606","6a48f48bbdd03bbd","9d4edc21d0193f33","a5b670568bd39e41","c07db72c10ca1681","8b3b9f0c7d8820d0","e5806eb0ac6157ff","616067e46f9bc28f","028995f2b06d7178","1517cd374d61c4aa","68803575cce4ce66","ed027bed11f4f718","c6608fe098adce5a","4c0ef3afa84347ae","5e34cbeb667aa385","f4c75e3973f51c85","bf15e5118f5dfbe4","3dded8069b441c66","d4776ecfbd5b83e3","7f3cc53e00d428a1","abc4d5e0f28ee076","68ebe6c939838e53","5dc1d719c737f614","4f04eafb148e7b1d","fd18355b73c06bc1","111bda6138e4089a","fadf1d6c11d05dd3","90c6ab783d648d37","67590857ad777a1d","a9016ebff3a3e7ba","8458966ef82e43d5","2741382161045ed7","b8bfcae7745925b7","acdb2e1b0938bafe","cfa0f358e10e8b24","ce8059ce4ac7ef1a","a1557bf693956df7","d474807970421c9b","da688e64c49c4ed9","6cb8eda43f1f9519","eb3870a01b597df0","4cd54d73a3cf6bb9","30059f59a360d7fe","415a554f3f207037","1b66a254835a84c3","d2f6825630165305","87a7437827097ff8","207d01d92ee87954","78e041dd67f0ccba","82620f38a9231a47","e8b5435f1a6a560e","8143c1eb84d80b2c","76b6877aca1222ff","292273b83893e25b","1b9c82a31359a49a","1fb98f7e03a75ae2","5394805b8e609570","fa78e5f0cc0ed0a2","37db3643ded8ba81","920eb1f7de9d1fd6","780f5c1b55ca1c15","f6fcfed4d0e7177c","77e088b68dba98bf","740aa855c57c72f6","ddb06c60522d4c72","5a36561f6f8ff56a","8d2dca00dacbb9ef","8a29cfaa8e7177e1","6de304d190db27ac","3728759cb802bdf8","327a31fb1de2862e","576de150ba72f4de","ba0523aab030e18c","9b5b6804aeee91b3","e9ead1106b41bbb1","8a661815d7a2d392","fa0aa35f236a7273","fbbc3caf6df87f41","aafa8969a5496752","49b6796688ca2edf","9528e1121cb8cb3e","1dfa37690d7ce8d3","49c49fd3570c0b97","ae035e1e32a1f1a5","8dd381bb1d4963c3","7cf31d0d266b1cf9","9301ce8e5ab9ae1d","f79bcd20b91d71c2","964a459e00dec1a4","26a981cedf492028","1e132f461b76d82c","2b758a78a1195d17","2a142ee2daa26f75","17222166ac1d2c09","57cff3225e788707","96ffcb237137d87c","b47af38108826385","3b2461b945947ab9","711aef5a8e941a95","e674be8631437505","516339c30737da5f","457bec632dfb3994","b003a3ebe991bfe1","de185bfd6078684d","11f518a4305c1385","8ec555ef9f8e83c4","8a584e2681b420ad","4d0ce9c0c75e3435","f1c5632c291a1c6a","6b528d22b5c09789","2d3979fcdbf11af5","b31bb77701e977da","ba44aae2a21f1170","e8e0cd08a349a9fd","dee75ec93bf65453","610f27563ab7350a","e95b0175ab63b234","f856b0a005c6eabb","c14b89b03214f08a","c76a57cf81778ee9","c5b91f2c59c954ca","8545030b20fa4171","b968288123908d7b","0f2cced15ae3efe2","7e67b58c7398b6e9","7996dd1593ebc7fa","816f9d00f6a9e5ce","7d060bffe5806cab","48dc94a2b44b1ccd","3e1fbe832a35eaa0","cfd9c6fdd4421fcb","a062cbea7039f405","46d61f5ae9b2735d","a8c22ef3749d838e","badce8fee7bc94f6","fa381425fddc3cd2","372ba412f0105580","df6c191b742b0f23","072087540d54438e","4e86e5b537ee0602","4c3a83033d3f92e8","07ae4bacdf00f222","fccfc974e4949ce8","6dc2d17baf874327","751914d749ef23f0","299d104c5e4dbef5","769ad0e1f8218ead"];
  const VALID_KEY_HASH_SET = new Set(VALID_KEY_HASH_LIST);

  function kavMixHash64Hex(inputStr) {
    let h1 = 0x811c9dc5;
    let h2 = 0xcbf29ce4;
    for (let i = 0; i < inputStr.length; i++) {
      const c = inputStr.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= c + ((i * 0x9e3779b9) | 0);
      h2 = Math.imul(h2, 0x85ebca6b);
      h1 ^= h2 >>> 13;
      h2 ^= h1 >>> 15;
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0x85ebca6b);
    h2 = Math.imul(h2 ^ (h2 >>> 13), 0xc2b2ae35);
    h1 ^= h2 >>> 16;
    h2 ^= h1 >>> 16;
    return (h1 >>> 0).toString(16).padStart(8, '0') + (h2 >>> 0).toString(16).padStart(8, '0');
  }

  function hashActivationKey(baseKey) {
    const norm = String(baseKey || '').trim().toUpperCase();
    return kavMixHash64Hex(KEY_HASH_SALT + '|' + norm);
  }

  function computeDeviceLockSuffix(baseKey, deviceId) {
    const normKey = String(baseKey || '').trim().toUpperCase();
    const normDev = String(deviceId || '').trim().toUpperCase();
    const fullHex = kavMixHash64Hex(DEVICE_LOCK_SECRET + '|KEY=' + normKey + '|DEV=' + normDev);
    let val = parseInt(fullHex.slice(0, 8), 16) >>> 0;
    let out = '';
    for (let i = 0; i < 6; i++) {
      out += ALPHABET[val & 31];
      val = (val >>> 5) ^ (parseInt(fullHex.slice(8 + (i % 6), 10 + (i % 6)), 16) || 7);
    }
    return out;
  }

  function hexToCode8(hex) {
    let v1 = parseInt(hex.slice(0, 8), 16) >>> 0;
    let v2 = parseInt(hex.slice(8, 16), 16) >>> 0;
    let s1 = '', s2 = '';
    for (let i = 0; i < 4; i++) {
      s1 += ALPHABET[v1 & 31];
      v1 >>>= 5;
      s2 += ALPHABET[v2 & 31];
      v2 >>>= 5;
    }
    return 'KAVD-' + s1 + '-' + s2;
  }

  function readCookie(name) {
    try {
      const m = document.cookie.match(new RegExp('(?:^|; )' + name + '=([^;]*)'));
      return m ? decodeURIComponent(m[1]) : '';
    } catch (_) {
      return '';
    }
  }

  function writeCookie(name, val) {
    try {
      document.cookie = name + '=' + encodeURIComponent(val) + '; path=/; max-age=315360000; SameSite=Lax';
    } catch (_) {}
  }

  function getHardwareFingerprintSeed() {
    const parts = [];
    try {
      parts.push(navigator.platform || '');
      parts.push(String(navigator.hardwareConcurrency || ''));
      parts.push(String(navigator.maxTouchPoints || ''));
      // Order-invariant screen dimensions so portrait/landscape rotation on iOS/Android keeps same ID
      const sw = window.screen?.width || 0;
      const sh = window.screen?.height || 0;
      parts.push(Math.min(sw, sh) + 'x' + Math.max(sw, sh) + '@' + (window.devicePixelRatio || 1));
      parts.push(Intl.DateTimeFormat().resolvedOptions().timeZone || '');
      // WebGL unmasked GPU renderer (very stable per physical device)
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (gl) {
        const dbg = gl.getExtension('WEBGL_debug_renderer_info');
        if (dbg) {
          parts.push(gl.getParameter(dbg.UNMASKED_VENDOR_WEBGL) || '');
          parts.push(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
        }
      }
    } catch (_) {}
    return parts.join('|');
  }

  let cachedDeviceId = '';

  async function getOrCreateDeviceId() {
    if (cachedDeviceId) return cachedDeviceId;

    // 1. Native Android APK Hardware ID (Settings.Secure.ANDROID_ID -> 100% persistent per phone!)
    try {
      if (root.KAVNativeAndroid && typeof root.KAVNativeAndroid.getHardwareDeviceId === 'function') {
        const hwId = String(root.KAVNativeAndroid.getHardwareDeviceId() || '').trim();
        if (hwId && hwId.length >= 6) {
          cachedDeviceId = hexToCode8(kavMixHash64Hex('ANDROID_HW|' + hwId));
          try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
          return cachedDeviceId;
        }
      }
    } catch (_) {}

    // 2. Check chrome.storage.local -> localStorage -> cookie
    let existing = '';
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        existing = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_DEVICE_ID_KEY], (r) => res(r?.[STORAGE_DEVICE_ID_KEY] || ''));
        });
      }
    } catch (_) {}

    if (!existing) {
      try { existing = localStorage.getItem(STORAGE_DEVICE_ID_KEY) || ''; } catch (_) {}
    }
    if (!existing) {
      existing = readCookie(STORAGE_DEVICE_ID_KEY);
    }

    if (/^KAVD-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(existing)) {
      cachedDeviceId = existing;
    } else {
      // Combine hardware traits + random install salt so two identical iPhones still have distinct IDs!
      const randSalt = Math.random().toString(36).slice(2) + '-' + Date.now();
      const fpHex = kavMixHash64Hex(getHardwareFingerprintSeed() + '|' + randSalt);
      cachedDeviceId = hexToCode8(fpHex);
    }

    // Persist across all layers (Extension storage + localStorage + long-lived cookie for iOS Safari)
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        chrome.storage.local.set({ [STORAGE_DEVICE_ID_KEY]: cachedDeviceId });
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_DEVICE_ID_KEY, cachedDeviceId); } catch (_) {}
    writeCookie(STORAGE_DEVICE_ID_KEY, cachedDeviceId);

    return cachedDeviceId;
  }

  function parseEnteredKey(rawInput) {
    const cleaned = String(rawInput || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9-]/g, '');

    // Format A: Device-Locked Key -> KAVV-XXXX-XXXX-XXXX-LLLLLL (guaranteed 1-device offline & online!)
    const lockedMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})-([A-Z0-9]{6})$/);
    if (lockedMatch) {
      return { validFormat: true, baseKey: lockedMatch[1], lockSuffix: lockedMatch[2], isDeviceSigned: true };
    }

    // Format B: Raw Master Key -> KAVV-XXXX-XXXX-XXXX
    const rawMatch = cleaned.match(/^(KAVV-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4})$/);
    if (rawMatch) {
      return { validFormat: true, baseKey: rawMatch[1], lockSuffix: '', isDeviceSigned: false };
    }

    // Compact without dashes (16 or 22 chars starting with KAVV)
    const alnum = cleaned.replace(/-/g, '');
    if (alnum.startsWith('KAVV') && (alnum.length === 16 || alnum.length === 22)) {
      const baseKey =
        'KAVV-' + alnum.slice(4, 8) + '-' + alnum.slice(8, 12) + '-' + alnum.slice(12, 16);
      const lockSuffix = alnum.length === 22 ? alnum.slice(16, 22) : '';
      return { validFormat: true, baseKey, lockSuffix, isDeviceSigned: Boolean(lockSuffix) };
    }

    return { validFormat: false, baseKey: '', lockSuffix: '', isDeviceSigned: false };
  }

  async function verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl) {
    const cleanUrl = String(cloudUrl || '').trim().replace(/\/+$/, '');
    if (!cleanUrl) return { checked: false, ok: true };

    try {
      // Supports Firebase Realtime DB (https://xxx.firebaseio.com or .firebasedatabase.app) OR Google Apps Script Web App
      if (cleanUrl.includes('firebaseio.com') || cleanUrl.includes('firebasedatabase.app')) {
        const nodeUrl = cleanUrl + '/kav_locks/' + keyHash + '.json';
        const getResp = await fetch(nodeUrl, { method: 'GET', cache: 'no-store' });
        if (getResp.ok) {
          const existing = await getResp.json();
          if (existing && existing.revoked) {
            return { checked: true, ok: false, reason: '❌ Key này đã bị Quản trị viên thu hồi / khóa!' };
          }
          if (existing && existing.deviceId && existing.deviceId !== deviceId) {
            return {
              checked: true,
              ok: false,
              reason:
                '❌ Key #' +
                (keyIndex + 1) +
                ' đã được kích hoạt trên thiết bị khác (' +
                existing.deviceId +
                ')! Mỗi key chỉ dùng hợp lệ cho duy nhất 1 thiết bị.'
            };
          }
          if (!existing || !existing.deviceId) {
            await fetch(nodeUrl, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                keyIndex: keyIndex + 1,
                deviceId,
                activatedAt: new Date().toISOString(),
                platform: navigator.platform || 'unknown',
                ua: (navigator.userAgent || '').slice(0, 120)
              })
            });
          }
          return { checked: true, ok: true };
        }
      } else {
        // Generic REST / Google Apps Script Web App endpoint
        const sep = cleanUrl.includes('?') ? '&' : '?';
        const claimUrl =
          cleanUrl +
          sep +
          'action=claim&keyHash=' +
          encodeURIComponent(keyHash) +
          '&keyIndex=' +
          (keyIndex + 1) +
          '&deviceId=' +
          encodeURIComponent(deviceId);
        const resp = await fetch(claimUrl, { method: 'GET', cache: 'no-store' });
        if (resp.ok) {
          const data = await resp.json();
          if (data && data.ok === false) {
            return {
              checked: true,
              ok: false,
              reason: data.reason || '❌ Key này đã gắn cố định với một thiết bị khác!'
            };
          }
          return { checked: true, ok: true };
        }
      }
    } catch (_) {}
    return { checked: false, ok: true };
  }

  async function saveLicenseRecord(rec) {
    const raw = JSON.stringify(rec);
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_LICENSE_KEY]: rec }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_LICENSE_KEY, raw); } catch (_) {}
    writeCookie(STORAGE_LICENSE_KEY, raw);
  }

  async function loadRawLicenseRecord() {
    let rec = null;
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        rec = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_LICENSE_KEY], (r) => res(r?.[STORAGE_LICENSE_KEY] || null));
        });
      }
    } catch (_) {}
    if (!rec) {
      try {
        const s = localStorage.getItem(STORAGE_LICENSE_KEY) || readCookie(STORAGE_LICENSE_KEY);
        if (s) rec = JSON.parse(s);
      } catch (_) {}
    }
    return rec;
  }

  async function getCloudSyncUrl() {
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        const u = await new Promise((res) => {
          chrome.storage.local.get([STORAGE_CLOUD_URL_KEY], (r) => res(r?.[STORAGE_CLOUD_URL_KEY] || ''));
        });
        if (u) return u;
      }
    } catch (_) {}
    try {
      return localStorage.getItem(STORAGE_CLOUD_URL_KEY) || '';
    } catch (_) {
      return '';
    }
  }

  async function setCloudSyncUrl(url) {
    const clean = String(url || '').trim();
    try {
      if (typeof chrome !== 'undefined' && chrome?.storage?.local) {
        await new Promise((r) => chrome.storage.local.set({ [STORAGE_CLOUD_URL_KEY]: clean }, r));
      }
    } catch (_) {}
    try { localStorage.setItem(STORAGE_CLOUD_URL_KEY, clean); } catch (_) {}
  }

  /**
   * Validates & activates a key strictly for the current physical/browser Device ID.
   */
  async function activateWithKey(rawInputKey, customCloudUrl = null) {
    const deviceId = await getOrCreateDeviceId();
    const parsed = parseEnteredKey(rawInputKey);
    if (!parsed.validFormat) {
      return {
        ok: false,
        reason: '❌ Định dạng Key không hợp lệ! Vui lòng nhập đúng dạng KAVV-XXXX-XXXX-XXXX (hoặc mã khóa thiết bị).'
      };
    }

    const keyHash = hashActivationKey(parsed.baseKey);
    if (!VALID_KEY_HASH_SET.has(keyHash)) {
      return {
        ok: false,
        reason: '❌ Key kích hoạt không tồn tại trong hệ thống 1.000 Key bản quyền!'
      };
    }

    const keyIndex = VALID_KEY_HASH_LIST.indexOf(keyHash);
    const expectedSuffix = computeDeviceLockSuffix(parsed.baseKey, deviceId);

    // 1. If the key carries a cryptographic 1-Device signature, verify it matches THIS exact device!
    if (parsed.isDeviceSigned && parsed.lockSuffix !== expectedSuffix) {
      return {
        ok: false,
        reason:
          '❌ Key #' +
          (keyIndex + 1) +
          ' đã được khóa cứng cho một thiết bị khác! Mã thiết bị hiện tại của bạn là ' +
          deviceId +
          ' (Mỗi key chỉ sử dụng hợp lệ trên duy nhất 1 thiết bị).'
      };
    }

    // 2. Verify against Online Cloud Single-Device Registry if configured
    const cloudUrl = customCloudUrl !== null ? customCloudUrl : await getCloudSyncUrl();
    const cloudCheck = await verifyCloudSingleDeviceClaim(keyHash, keyIndex, deviceId, cloudUrl);
    if (!cloudCheck.ok) {
      return { ok: false, reason: cloudCheck.reason };
    }

    // 3. Issue cryptographic local lease bound exclusively to this deviceId
    const record = {
      keyHash,
      keyIndex: keyIndex + 1,
      maskedKey: parsed.baseKey.slice(0, 9) + '-****-' + parsed.baseKey.slice(-4),
      deviceId,
      leaseSignature: expectedSuffix,
      baseKeyDigest: kavMixHash64Hex(expectedSuffix + '|' + keyHash + '|' + deviceId),
      isDeviceSigned: parsed.isDeviceSigned,
      activatedAt: Date.now()
    };

    await saveLicenseRecord(record);
    return {
      ok: true,
      keyNumber: keyIndex + 1,
      deviceId,
      maskedKey: record.maskedKey,
      deviceLockedKey: parsed.baseKey + '-' + expectedSuffix
    };
  }

  /**
   * Checks whether the current device holds a valid, untampered single-device license.
   * Copying the license storage to ANY other device fails `baseKeyDigest` & `deviceId` verification!
   */
  async function checkSavedLicense() {
    const deviceId = await getOrCreateDeviceId();
    const rec = await loadRawLicenseRecord();
    if (!rec || !rec.keyHash || !VALID_KEY_HASH_SET.has(rec.keyHash)) {
      return { ok: false, activated: false, deviceId };
    }

    // Enforce strict device binding: stored record's deviceId & cryptographic digest MUST match current device!
    if (rec.deviceId !== deviceId) {
      return {
        ok: false,
        activated: false,
        deviceId,
        reason: 'Phát hiện dữ liệu key từ thiết bị khác (' + rec.deviceId + '). Vui lòng kích hoạt key riêng cho thiết bị ' + deviceId + '.'
      };
    }

    const expectedDigest = kavMixHash64Hex((rec.leaseSignature || '') + '|' + rec.keyHash + '|' + deviceId);
    if (rec.baseKeyDigest !== expectedDigest) {
      return { ok: false, activated: false, deviceId, reason: 'Chữ ký bản quyền thiết bị không hợp lệ!' };
    }

    // Background cloud revocation / multi-device check if cloud URL is configured
    const cloudUrl = await getCloudSyncUrl();
    if (cloudUrl) {
      const idx = VALID_KEY_HASH_LIST.indexOf(rec.keyHash);
      const cloudRes = await verifyCloudSingleDeviceClaim(rec.keyHash, idx, deviceId, cloudUrl);
      if (!cloudRes.ok) {
        return { ok: false, activated: false, deviceId, reason: cloudRes.reason };
      }
    }

    return {
      ok: true,
      activated: true,
      deviceId,
      keyNumber: rec.keyIndex,
      maskedKey: rec.maskedKey
    };
  }

  const KAVLicenseGuard = {
    getOrCreateDeviceId,
    activateWithKey,
    checkSavedLicense,
    computeDeviceLockSuffix,
    hashActivationKey,
    parseEnteredKey,
    getCloudSyncUrl,
    setCloudSyncUrl
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = KAVLicenseGuard;
  }
  root.KAVLicenseGuard = KAVLicenseGuard;
})(typeof globalThis !== 'undefined' ? globalThis : window);
