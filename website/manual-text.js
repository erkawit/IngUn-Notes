// The words of the user guide. [[Ctrl+N]] is a key, {{เสร็จ}} a button in the app, <span data-p="android"> text for
// some systems only, <figure data-shot> a real screenshot from img/tour/, <div data-demo> something to try.
// Describe only what the published version does.
window.MANUAL = {
GROUPS: [["start", "เริ่มต้น", "Getting started"], ["write", "จดและจัดโน้ต", "Writing and sorting"], ["sync", "ซิงค์ทุกเครื่อง", "Every device"], ["more", "อื่น ๆ", "More"]],
PAGES: [
{ id: "welcome", group: "start", th: { title: "ยินดีต้อนรับ", sum: "" }, en: { title: "Welcome", sum: "" } },
{ id: "install", group: "start",
th: { title: "ติดตั้ง IngUn Notes", sum: "ดาวน์โหลดตัวติดตั้งของระบบคุณ แล้วเปิดใช้ได้เลย ไม่ต้องลงโปรแกรมอื่นเพิ่ม", body: `
<h2>ติดตั้ง</h2>
<ol class="steps">
<li data-p="windows">ดาวน์โหลด <code>IngUn-Notes-Setup-x64.exe</code> จาก<a href="/#download">หน้าดาวน์โหลด</a> แล้วเปิดไฟล์</li>
<li data-p="windows">ถ้ามีหน้าต่างสีน้ำเงิน Windows protected your PC ให้กด {{More info}} แล้ว {{Run anyway}} คำเตือนนี้ขึ้นเพราะตัวติดตั้งยังไม่มีใบรับรองผู้เผยแพร่ ไม่ได้แปลว่าพบไวรัส</li>
<li data-p="windows">ทำตามตัวติดตั้งจนเสร็จ แอพรวมทุกอย่างที่ต้องใช้ไว้ในตัวแล้ว จึงไม่ต้องลง Visual C++ Redistributable และไม่ขึ้นข้อความหา <code>VCRUNTIME140_1.dll</code></li>
<li data-p="mac">ดาวน์โหลด <code>IngUn-Notes-macOS-universal.dmg</code> เปิดไฟล์ แล้วลากไอคอน IngUn Notes ไปที่ Applications</li>
<li data-p="mac">เปิดแอพครั้งแรก ถ้า Mac แจ้งว่าเปิดไม่ได้ ให้กด {{Done}} แล้วไปที่ System Settings &gt; Privacy &amp; Security กด {{Open Anyway}}</li>
<li data-p="linux">Ubuntu หรือ Debian: ดาวน์โหลด <code>IngUn-Notes-Linux-x64.deb</code> แล้วเปิดด้วยตัวติดตั้งแพ็กเกจ หรือพิมพ์ <code>sudo apt install ./IngUn-Notes-Linux-x64.deb</code></li>
<li data-p="linux">Linux อื่น: แตกไฟล์ <code>IngUn-Notes-Linux-x64.tar.gz</code> แล้วรัน <code>./install.sh</code> แอพจะอยู่ในรายการแอพของคุณ ต้องมี WebKitGTK 4.1</li>
<li data-p="android">ดาวน์โหลด <code>IngUn-Notes-Android.apk</code> ด้วยมือถือ แล้วแตะเพื่อเปิด</li>
<li data-p="android">ถ้าเครื่องถาม ให้อนุญาตเบราว์เซอร์ติดตั้งแอพ แล้วปิดสิทธิ์นี้ได้หลังติดตั้งเสร็จ</li>
</ol>
<div class="tip"><img src="img/logo.png" alt=""><div><b>ใช้ได้ทันทีโดยไม่ต้องมีบัญชี</b>โน้ตจะอยู่ในเครื่องนี้ เมื่ออยากให้โน้ตตามไปเครื่องอื่น ค่อยเข้าสู่ระบบบัญชี IngUn และเชื่อม Google Drive ทีหลัง</div></div>
<h2>อัปเดต</h2><p>แอพถาม GitHub ว่ามีรุ่นใหม่หรือไม่ ถ้ามี จะมีจุดที่ {{ตั้งค่า}} และปุ่ม {{ดาวน์โหลด}} ให้กด ปิดการตรวจได้ในหน้าตั้งค่า</p>` },
en: { title: "Install IngUn Notes", sum: "Download the installer for your system and open it. Nothing else to install.", body: `
<h2>Install</h2>
<ol class="steps">
<li data-p="windows">Download <code>IngUn-Notes-Setup-x64.exe</code> from the <a href="/#download">download section</a> and open it.</li>
<li data-p="windows">If a blue window says Windows protected your PC, press {{More info}}, then {{Run anyway}}. It appears because the installer has no publisher certificate yet, not because of a virus.</li>
<li data-p="windows">Follow the installer to the end. The app brings everything it needs, so there is no Visual C++ Redistributable to install and no message about <code>VCRUNTIME140_1.dll</code>.</li>
<li data-p="mac">Download <code>IngUn-Notes-macOS-universal.dmg</code>, open it and drag IngUn Notes to Applications.</li>
<li data-p="mac">Open the app. If your Mac says it cannot be opened, press {{Done}}, then go to System Settings &gt; Privacy &amp; Security and press {{Open Anyway}}.</li>
<li data-p="linux">Ubuntu or Debian: download <code>IngUn-Notes-Linux-x64.deb</code> and open it with your package installer, or type <code>sudo apt install ./IngUn-Notes-Linux-x64.deb</code>.</li>
<li data-p="linux">Other Linux: unpack <code>IngUn-Notes-Linux-x64.tar.gz</code> and run <code>./install.sh</code>. The app appears in your list of apps. It needs WebKitGTK 4.1.</li>
<li data-p="android">Download <code>IngUn-Notes-Android.apk</code> on your phone and tap it.</li>
<li data-p="android">If asked, allow your browser to install apps. You can turn this off again afterwards.</li>
</ol>
<div class="tip"><img src="img/logo.png" alt=""><div><b>Use it at once, no account needed</b>Your notes stay on this device. When you want them on your other devices too, sign in to your IngUn account and connect Google Drive later.</div></div>
<h2>Updates</h2><p>The app asks GitHub for new versions. When there is one, {{Settings}} shows a dot and a {{Download}} button. You can turn this off in the settings.</p>` } },
{ id: "first", group: "start",
th: { title: "จดโน้ตแรก", sum: "กดจดโน้ต พิมพ์ แล้วกดเสร็จ โน้ตบันทึกเองขณะพิมพ์", body: `
<figure data-shot="1-notes" data-alt="หน้าโน้ต มีโน้ตที่ปักหมุดด้านบน และโน้ตอื่นเรียงเป็นตาราง"></figure>
<h2>สร้างโน้ต</h2>
<ol class="steps">
<li><span data-p="windows mac linux">กดช่อง {{จดโน้ต...}} ด้านบน หรือกด [[Ctrl+N]]</span><span data-p="android">แตะปุ่ม {{+}} สีเหลืองที่มุมขวาล่าง</span></li>
<li>พิมพ์ชื่อเรื่อง แล้วกด [[Enter]] เพื่อไปเขียนเนื้อความ ชื่อเรื่องเว้นว่างได้</li>
<li>กด {{เสร็จ}}<span data-p="windows mac linux"> หรือ [[Esc]]</span><span data-p="android"> หรือปุ่มย้อนกลับ</span> โน้ตจะไปอยู่ในหน้าโน้ต</li>
</ol>
<div class="tip"><img src="img/logo.png" alt=""><div><b>ไม่มีปุ่มบันทึก</b>ทุกตัวอักษรที่พิมพ์ถูกเก็บทันที ปิดแอพกลางคันก็ไม่หาย โน้ตที่ไม่ได้พิมพ์อะไรเลยจะไม่ถูกเก็บ</div></div>
<h2>แก้ไขโน้ต</h2><p>กดที่โน้ตเพื่อเปิด แก้แล้วกด {{เสร็จ}} ด้านล่างของโน้ตบอกว่าแก้ไขล่าสุดเมื่อไร</p>
<p data-p="android">บน Android แชร์ข้อความจากแอพอื่นมาที่ IngUn Notes ได้ แอพจะเปิดเป็นโน้ตใหม่ให้ดูก่อน</p>` },
en: { title: "Your first note", sum: "Press Take a note, type, then Done. Notes save themselves as you type.", body: `
<figure data-shot="1-notes" data-alt="The notes page, with pinned notes on top and the others in a grid"></figure>
<h2>Make a note</h2>
<ol class="steps">
<li><span data-p="windows mac linux">Press {{Take a note...}} at the top, or [[Ctrl+N]].</span><span data-p="android">Tap the yellow {{+}} button at the bottom right.</span></li>
<li>Type a title and press [[Enter]] to write the text. The title may stay empty.</li>
<li>Press {{Done}}<span data-p="windows mac linux"> or [[Esc]]</span><span data-p="android"> or the back button</span>. The note goes to the notes page.</li>
</ol>
<div class="tip"><img src="img/logo.png" alt=""><div><b>There is no save button</b>Every letter is kept at once, even if the app closes. A note with nothing in it is not kept.</div></div>
<h2>Edit a note</h2><p>Press a note to open it, change it and press {{Done}}. The bottom of the note shows when it was last edited.</p>
<p data-p="android">On Android you can share text from another app to IngUn Notes. It opens as a new note for you to look at first.</p>` } },
{ id: "lists", group: "write",
th: { title: "รายการที่ติ๊กได้", sum: "รายการซื้อของหรืองานที่ต้องทำ ติ๊กแล้วรายการย้ายลงไปเอง", body: `
<figure data-shot="2-list" data-alt="โน้ตรายการซื้อของ มีช่องติ๊กหน้าแต่ละรายการ และรายการที่ติ๊กแล้วอยู่ด้านล่าง"></figure>
<h2>สร้างรายการ</h2>
<ul><li><span data-p="windows mac linux">กดปุ่มรายการที่ขวาของช่อง {{จดโน้ต...}} หรือกด [[Ctrl+Shift+N]]</span><span data-p="android">สร้างโน้ตใหม่ แล้วแตะปุ่ม {{เปลี่ยนเป็นรายการ}} ด้านล่าง</span></li>
<li>พิมพ์รายการ แล้วกด [[Enter]] เพื่อเพิ่มรายการถัดไป กด [[Backspace]] ในรายการว่างเพื่อลบ</li>
<li>ลากที่จุดด้านหน้ารายการเพื่อสลับลำดับ</li>
<li>ปุ่ม {{เปลี่ยนเป็นข้อความ}} รวมรายการกลับเป็นข้อความบรรทัดละรายการ และสลับกลับได้เสมอ</li></ul>
<div data-demo="list"></div>
<p>ถ้าไม่อยากให้รายการที่ติ๊กแล้วย้ายลงไป ปิดได้ที่ {{ตั้งค่า}} &gt; {{ย้ายรายการที่เลือกแล้วไปไว้ท้าย}}</p>` },
en: { title: "Tick lists", sum: "For shopping and to-dos. Ticked items move down by themselves.", body: `
<figure data-shot="2-list" data-alt="A shopping list with a tick box before each item and ticked items at the bottom"></figure>
<h2>Make a list</h2>
<ul><li><span data-p="windows mac linux">Press the list button at the right of {{Take a note...}}, or [[Ctrl+Shift+N]].</span><span data-p="android">Make a new note, then tap {{Show tick boxes}} at the bottom.</span></li>
<li>Type an item and press [[Enter]] for the next one. [[Backspace]] in an empty item removes it.</li>
<li>Drag the dots in front of an item to change the order.</li>
<li>{{Hide tick boxes}} turns the list back into text, one item per line, and back again.</li></ul>
<div data-demo="list"></div>
<p>If ticked items should stay where they are, turn off {{Settings}} &gt; {{Move ticked items to the bottom}}.</p>` } },
{ id: "organize", group: "write",
th: { title: "ปักหมุด สี และป้ายกำกับ", sum: "ให้โน้ตสำคัญอยู่บนสุด แยกด้วยสี และจัดกลุ่มด้วยป้าย", body: `
<h2>ปักหมุด</h2><p>กดรูปหมุดที่มุมขวาบนของโน้ต โน้ตจะขึ้นไปอยู่ในส่วน {{ปักหมุด}} ด้านบนเสมอ กดอีกครั้งเพื่อเลิกปักหมุด</p>
<h2>สีพื้น</h2><p>กดปุ่มจานสีในโน้ต แล้วเลือกสี มี 11 สีที่อ่านง่ายทั้งโทนสว่างและมืด</p>
<div data-demo="color"></div>
<h2>ป้ายกำกับ</h2>
<ol class="steps"><li>ในโน้ต กดปุ่มป้าย แล้วพิมพ์ชื่อป้าย เช่น งาน หรือ บ้าน</li><li>ติ๊กป้ายที่มีอยู่ หรือกด {{สร้างป้าย}} เพื่อเพิ่มป้ายใหม่ โน้ตหนึ่งมีได้หลายป้าย</li><li>กดชื่อป้ายในแถบข้างเพื่อดูเฉพาะโน้ตที่มีป้ายนั้น</li></ol>
<figure data-shot="4-labels" data-alt="หน้าป้ายกำกับงาน แสดงเฉพาะโน้ตที่มีป้ายงาน"></figure>
<p>เปลี่ยนชื่อหรือลบป้ายได้ที่ {{แก้ไขป้ายกำกับ}} ในแถบข้าง การเปลี่ยนมีผลกับทุกโน้ตที่มีป้ายนั้น และการลบป้ายไม่ลบโน้ต</p>` },
en: { title: "Pins, colours and labels", sum: "Keep important notes on top, tell them apart by colour and group them with labels.", body: `
<h2>Pin</h2><p>Press the pin at the top right of a note. It moves to {{Pinned}} at the top and stays there. Press it again to unpin.</p>
<h2>Background colour</h2><p>Press the palette button in a note and choose a colour. There are 11, all easy to read in light and dark.</p>
<div data-demo="color"></div>
<h2>Labels</h2>
<ol class="steps"><li>In a note, press the label button and type a name such as work or home.</li><li>Tick a label you have, or press {{Create label}} for a new one. A note can have several.</li><li>Choose a label in the side bar to see only its notes.</li></ol>
<figure data-shot="4-labels" data-alt="The work label, showing only the notes with that label"></figure>
<p>Rename or delete labels under {{Edit labels}} in the side bar. A change applies to every note with that label, and deleting a label keeps the notes.</p>` } },
{ id: "search", group: "write",
th: { title: "ค้นหา", sum: "พิมพ์คำ แล้วโน้ตที่ตรงจะเหลืออยู่ทันที", body: `
<p><span data-p="windows mac linux">กดช่อง {{ค้นหาโน้ต}} ด้านบน หรือกด [[Ctrl+F]]</span><span data-p="android">แตะช่อง {{ค้นหาโน้ต}} ด้านบน</span> แล้วพิมพ์ แอพค้นทั้งชื่อเรื่อง เนื้อความ รายการในลิสต์ และป้ายกำกับ ใส่หลายคำได้ โน้ตต้องมีทุกคำ</p>
<div data-demo="search"></div>
<p>ผลค้นหารวมโน้ตที่เก็บถาวรด้วย แต่ไม่รวมโน้ตในถังขยะ ลบคำค้นหาเพื่อกลับไปหน้าเดิม</p>
<figure data-shot="5-search" data-alt="ค้นหาคำว่าตลาด เหลือโน้ตทริปเชียงใหม่โน้ตเดียว"></figure>` },
en: { title: "Search", sum: "Type a word and only the notes that match stay.", body: `
<p><span data-p="windows mac linux">Press {{Search notes}} at the top, or [[Ctrl+F]],</span><span data-p="android">Tap {{Search notes}} at the top</span> and type. The app searches titles, text, list items and labels. With several words, a note needs all of them.</p>
<div data-demo="search"></div>
<p>Results include archived notes but not the trash. Clear the search to go back.</p>
<figure data-shot="5-search" data-alt="A search for a word leaves one matching note"></figure>` } },
{ id: "archive", group: "write",
th: { title: "เก็บถาวรและถังขยะ", sum: "เก็บโน้ตที่ไม่ได้ใช้ให้พ้นทาง หรือลบ แล้วกู้คืนได้ใน 30 วัน", body: `
<h2>เก็บถาวร</h2><p>กดปุ่มเก็บถาวรในโน้ต โน้ตจะหายจากหน้าโน้ตไปอยู่ที่ {{เก็บถาวร}} แต่ยังค้นหาเจอ กด {{เลิกเก็บถาวร}} เพื่อเอากลับ</p>
<h2>ลบ</h2><p>กดปุ่มถังขยะ โน้ตจะย้ายไปที่ {{ถังขยะ}} และมีปุ่ม {{เลิกทำ}} ขึ้นด้านล่างสักครู่ โน้ตในถังขยะถูกลบถาวรเมื่อครบ 30 วัน</p>
<ul><li>{{กู้คืน}} เอาโน้ตกลับไปที่เดิม</li><li>{{ลบถาวร}} ลบโน้ตทันที แอพจะถามก่อน</li><li>{{ล้างถังขยะ}} ลบทุกโน้ตในถังขยะ</li></ul>
<div class="warn"><img src="img/logo.png" alt=""><div><b>ถ้าเชื่อม Google Drive ไว้</b>โน้ตที่ลบถาวรจะหายจากทุกเครื่อง และไฟล์ของโน้ตจะไปอยู่ในถังขยะของ Google Drive อีก 30 วัน กู้คืนจากที่นั่นได้ แต่ถ้าอีกเครื่องแก้โน้ตนั้นก่อนซิงค์ โน้ตจะไม่ถูกลบ เพราะการแก้ไขสำคัญกว่า</div></div>` },
en: { title: "Archive and trash", sum: "Move notes you no longer need out of the way, or delete them and bring them back within 30 days.", body: `
<h2>Archive</h2><p>Press the archive button in a note. It leaves the notes page for {{Archive}} but still shows in search. {{Unarchive}} brings it back.</p>
<h2>Delete</h2><p>Press the trash button. The note moves to {{Trash}} and {{Undo}} shows at the bottom for a moment. Notes in the trash are deleted for good after 30 days.</p>
<ul><li>{{Restore}} puts the note back.</li><li>{{Delete forever}} deletes it at once, after a question.</li><li>{{Empty trash}} deletes every note in the trash.</li></ul>
<div class="warn"><img src="img/logo.png" alt=""><div><b>With Google Drive connected</b>A note deleted for good leaves every device, and its file goes to the trash of Google Drive for 30 days, where you can restore it. If another device changes the note before it syncs, the note is kept, because a change counts more than a delete.</div></div>` } },
{ id: "account", group: "sync",
th: { title: "บัญชี IngUn", sum: "บัญชีเดียวใช้ได้ทุกแอพของ IngUn เก็บเฉพาะการตั้งค่า ไม่เก็บโน้ต", body: `
<h2>เข้าสู่ระบบหรือสมัคร</h2>
<ol class="steps"><li>ไปที่ {{ตั้งค่า}} หัวข้อ {{บัญชี IngUn}}</li><li>ใส่อีเมลและรหัสผ่าน แล้วกด {{เข้าสู่ระบบ}} ถ้ายังไม่มีบัญชี กด {{สมัครบัญชีใหม่}} ใช้รหัสผ่านอย่างน้อย 8 ตัวที่ไม่ใช่รหัสที่พบบ่อย</li><li>ถ้าเคยสมัครในแอพอื่นของ IngUn เช่น IngUn Desk ให้ใช้บัญชีเดิมได้เลย</li></ol>
<h2>บัญชีเก็บอะไร</h2><p>บัญชีเก็บอีเมล และการตั้งค่าของ IngUn Notes คือ โทนสี ภาษา มุมมอง การเรียง และการย้ายรายการที่ติ๊ก เมื่อเปลี่ยนในเครื่องหนึ่ง เครื่องอื่นจะเปลี่ยนตาม <b>โน้ตไม่ได้ไปอยู่ในบัญชี</b> โน้ตอยู่ใน Google Drive ของคุณ</p>
<h2>ออกจากระบบ</h2><p>กด {{ออกจากระบบ}} โน้ตยังอยู่ในเครื่อง แต่แอพจะเลิกเชื่อม Google Drive ในเครื่องนี้ด้วย</p>` },
en: { title: "IngUn account", sum: "One account for every IngUn app. It keeps settings, never notes.", body: `
<h2>Sign in or sign up</h2>
<ol class="steps"><li>Go to {{Settings}}, {{IngUn account}}.</li><li>Enter your email and password and press {{Sign in}}. Without an account, press {{Create account}}, with a password of at least 8 characters that is not a common one.</li><li>If you signed up in another IngUn app such as IngUn Desk, use the same account.</li></ol>
<h2>What the account keeps</h2><p>Your email, and the settings of IngUn Notes: theme, language, view, sort order and where ticked items go. Change them on one device and the others follow. <b>Notes never go to the account</b>; they live in your Google Drive.</p>
<h2>Sign out</h2><p>Press {{Sign out}}. Your notes stay on the device, but Google Drive is disconnected on this device too.</p>` } },
{ id: "drive", group: "sync",
th: { title: "เชื่อม Google Drive", sum: "ให้โน้ตตามไปทุกเครื่อง โดยเก็บใน Google Drive ของคุณเอง", body: `
<ol class="steps"><li>เข้าสู่ระบบบัญชี IngUn ก่อน</li><li>ที่ {{ตั้งค่า}} หัวข้อ {{Google Drive ของคุณ}} กด {{เชื่อม Google Drive}}</li><li>หน้าของ Google จะเปิดใน<span data-p="windows mac linux">เบราว์เซอร์</span><span data-p="android">เบราว์เซอร์ของมือถือ</span> เลือกบัญชี Google แล้วกดอนุญาต</li><li>เมื่อหน้าเว็บบอกว่าเชื่อมแล้ว กลับมาที่ IngUn Notes โน้ตจะเริ่มซิงค์ทันที</li><li>ทำแบบเดียวกันในเครื่องอื่น ด้วยบัญชี IngUn และบัญชี Google เดียวกัน</li></ol>
<figure data-shot="7-settings" data-alt="หน้าตั้งค่า มีหัวข้อบัญชี IngUn และ Google Drive ของคุณ"></figure>
<h2>โน้ตไปอยู่ที่ไหน</h2><p>ในโฟลเดอร์ <code>IngUn Notes</code> ใน My Drive หนึ่งไฟล์ต่อหนึ่งโน้ต กด {{เปิดใน Google Drive}} เพื่อดู อย่าแก้หรือย้ายไฟล์ในโฟลเดอร์นั้นเอง ให้แก้ในแอพ</p>
<div class="tip"><img src="img/logo.png" alt=""><div><b>แอพเห็นเฉพาะไฟล์ของตัวเอง</b>สิทธิ์ที่ขอคือ <code>drive.file</code> แอพเห็นและแก้ได้เฉพาะไฟล์ที่ IngUn Notes สร้าง ไม่เห็นเอกสารหรือรูปอื่นใน Drive และแอพไม่เห็นรหัสผ่าน Google ของคุณ</div></div>
<h2>ซิงค์เมื่อไร</h2><ul><li>ไม่กี่วินาทีหลังคุณแก้โน้ต</li><li>ทุก 5 นาที และทุกครั้งที่กลับมาที่แอพ</li><li>เมื่อกดไอคอนเมฆด้านบน หรือ {{ซิงค์ตอนนี้}}</li></ul>
<p>ไอคอนเมฆด้านบนบอกสถานะ หมุนอยู่คือกำลังซิงค์ มีขีดคือยังไม่ได้เชื่อม เป็นสีแดงคือซิงค์ไม่สำเร็จ ชี้ค้างไว้เพื่อดูเหตุผล</p>
<h2>เลิกเชื่อม</h2><p>กด {{เลิกเชื่อม}} แอพคืนสิทธิ์ให้ Google ทันที โน้ตยังอยู่ทั้งในเครื่องและใน Drive</p>` },
en: { title: "Connect Google Drive", sum: "Your notes follow you to every device, kept in your own Google Drive.", body: `
<ol class="steps"><li>Sign in to your IngUn account first.</li><li>In {{Settings}}, {{Your Google Drive}}, press {{Connect Google Drive}}.</li><li>Google's page opens in your <span data-p="windows mac linux">browser</span><span data-p="android">phone's browser</span>. Choose your Google account and allow access.</li><li>When the page says it is connected, go back to IngUn Notes. Syncing starts at once.</li><li>Do the same on your other devices, with the same IngUn and Google accounts.</li></ol>
<figure data-shot="7-settings" data-alt="Settings with the IngUn account and Your Google Drive"></figure>
<h2>Where the notes go</h2><p>Into the folder <code>IngUn Notes</code> in My Drive, one file for each note. Press {{Open in Google Drive}} to see it. Change notes in the app, not the files in that folder.</p>
<div class="tip"><img src="img/logo.png" alt=""><div><b>The app sees only its own files</b>It asks for <code>drive.file</code>: it sees and changes only the files IngUn Notes made, not your other documents or photos, and never your Google password.</div></div>
<h2>When it syncs</h2><ul><li>A few seconds after you change a note</li><li>Every 5 minutes, and whenever you come back to the app</li><li>When you press the cloud at the top, or {{Sync now}}</li></ul>
<p>The cloud at the top shows the state: turning while it syncs, crossed out when Google Drive is not connected, red when a sync failed. Point at it to see why.</p>
<h2>Disconnect</h2><p>Press {{Disconnect}}. The app hands the permission back to Google at once. Your notes stay on the device and in Drive.</p>` } },
{ id: "offline", group: "sync",
th: { title: "ไม่มีเน็ต และแก้สองเครื่องพร้อมกัน", sum: "จดต่อได้เสมอ ข้อความที่พิมพ์ไม่หาย", body: `
<p>IngUn Notes เก็บทุกโน้ตไว้ในเครื่อง จึงจด แก้ และค้นได้แม้ไม่มีเน็ต เมื่อกลับมาออนไลน์ แอพจะซิงค์ให้เอง</p>
<h2>ถ้าแก้โน้ตเดียวกันบนสองเครื่อง</h2><p>เช่น แก้รายการซื้อของในมือถือตอนไม่มีเน็ต และแก้ในคอมพิวเตอร์ด้วย เมื่อซิงค์ แอพเก็บไว้ทั้งสองแบบ</p>
<ul><li>แบบที่แก้ทีหลังเป็นโน้ตหลัก</li><li>อีกแบบเป็นโน้ตใหม่ที่มีป้าย <span class="ui">⟲</span> และข้อความว่าเป็นสำเนาจากการแก้ไขพร้อมกันบนสองเครื่อง</li><li>ดูทั้งสองแบบ รวมสิ่งที่ต้องการไว้ในโน้ตเดียว แล้วลบอีกแบบ</li></ul>` },
en: { title: "Offline, and two devices at once", sum: "You can always keep writing, and nothing you type is lost.", body: `
<p>IngUn Notes keeps every note on the device, so you can write, edit and search without internet. When you are back online, it syncs by itself.</p>
<h2>If the same note changes on two devices</h2><p>Say you edit the shopping list on your phone while offline, and on your computer too. When they sync, the app keeps both.</p>
<ul><li>The version edited last keeps the note.</li><li>The other becomes a new note marked <span class="ui">⟲</span>, saying it is a copy from editing on two devices at once.</li><li>Look at both, keep what you want in one, and delete the other.</li></ul>` } },
{ id: "settings", group: "more",
th: { title: "ตั้งค่า", sum: "หน้าตา ภาษา การเรียง และอัปเดต", body: `
<div class="wide"><table><thead><tr><th>ตั้งค่า</th><th>ทำอะไร</th></tr></thead><tbody>
<tr><td>โทนสี</td><td>ตามระบบ สว่าง หรือมืด</td></tr><tr><td>ภาษา</td><td>ตามระบบ ไทย หรือ English</td></tr><tr><td>มุมมอง</td><td>ตาราง หรือรายการ ปุ่มด้านบนสลับได้ด้วย</td></tr><tr><td>เรียงโน้ตตาม</td><td>แก้ไขล่าสุด สร้างล่าสุด หรือชื่อเรื่อง</td></tr><tr><td>ย้ายรายการที่เลือกแล้วไปไว้ท้าย</td><td>เปิดหรือปิด</td></tr><tr><td>ตรวจหารุ่นใหม่อัตโนมัติ</td><td>เปิดหรือปิด</td></tr>
</tbody></table></div><p>5 ข้อแรกซิงค์ผ่านบัญชี IngUn เมื่อเข้าสู่ระบบ</p>` },
en: { title: "Settings", sum: "Looks, language, sort order and updates.", body: `
<div class="wide"><table><thead><tr><th>Setting</th><th>What it does</th></tr></thead><tbody>
<tr><td>Theme</td><td>System, light or dark</td></tr><tr><td>Language</td><td>System, ไทย or English</td></tr><tr><td>View</td><td>Grid or list; the button at the top switches too</td></tr><tr><td>Sort notes by</td><td>Last edited, last created or title</td></tr><tr><td>Move ticked items to the bottom</td><td>On or off</td></tr><tr><td>Look for new versions</td><td>On or off</td></tr>
</tbody></table></div><p>The first five sync through your IngUn account when you are signed in.</p>` } },
{ id: "keys", group: "more", computer: true,
th: { title: "ปุ่มลัด", sum: "บนคอมพิวเตอร์", body: `
<div class="wide"><table><thead><tr><th>ทำอะไร</th><th>ปุ่ม</th></tr></thead><tbody>
<tr><td>โน้ตใหม่</td><td>[[Ctrl+N]]</td></tr><tr><td>รายการใหม่</td><td>[[Ctrl+Shift+N]]</td></tr><tr><td>ค้นหา</td><td>[[Ctrl+F]]</td></tr><tr><td>เพิ่มรายการถัดไป</td><td>[[Enter]]</td></tr><tr><td>ลบรายการว่าง</td><td>[[Backspace]]</td></tr><tr><td>ปิดโน้ต</td><td>[[Esc]] หรือ [[Ctrl+Enter]]</td></tr>
</tbody></table></div>` },
en: { title: "Keyboard shortcuts", sum: "On a computer", body: `
<div class="wide"><table><thead><tr><th>Action</th><th>Keys</th></tr></thead><tbody>
<tr><td>New note</td><td>[[Ctrl+N]]</td></tr><tr><td>New list</td><td>[[Ctrl+Shift+N]]</td></tr><tr><td>Search</td><td>[[Ctrl+F]]</td></tr><tr><td>Next list item</td><td>[[Enter]]</td></tr><tr><td>Remove an empty item</td><td>[[Backspace]]</td></tr><tr><td>Close the note</td><td>[[Esc]] or [[Ctrl+Enter]]</td></tr>
</tbody></table></div>` } },
{ id: "help", group: "more",
th: { title: "แก้ปัญหา", sum: "เมื่อบางอย่างไม่เป็นอย่างที่คิด", body: `
<details><summary>ปุ่มเชื่อม Google Drive ไม่มี หรือบอกว่ารุ่นนี้ยังไม่ได้ตั้งค่า</summary><div><p>รุ่นที่สร้างโดยไม่มีการลงทะเบียนกับ Google ใช้ Google Drive ไม่ได้ ให้ใช้ไฟล์จากหน้าดาวน์โหลดของเว็บนี้</p></div></details>
<details><summary>Google บอกว่าแอพยังไม่ได้รับการตรวจสอบ</summary><div><p>ระหว่างที่ Google ตรวจแอพ อาจมีหน้าเตือนนี้ ตรวจว่าชื่อแอพคือ IngUn Notes แล้วกด {{ขั้นสูง}} และ {{ไปที่ IngUn Notes}} สิทธิ์ที่ขอยังคงเป็นเฉพาะไฟล์ของแอพเอง</p></div></details>
<details><summary>ซิงค์ไม่สำเร็จ ไอคอนเมฆเป็นสีแดง</summary><div><ul><li>ต่ออินเทอร์เน็ตไม่ได้: แอพจะลองอีกครั้งในหนึ่งนาที</li><li>Google Drive เต็ม: ลบไฟล์ใน Drive หรือเพิ่มพื้นที่</li><li>การเข้าสู่ระบบหมดอายุ: เช่น คุณถอนสิทธิ์ในบัญชี Google แอพจะเลิกเชื่อมเอง ให้กดเชื่อมใหม่</li></ul></div></details>
<details><summary>เข้าสู่ระบบบัญชี IngUn ไม่ได้</summary><div><p>ตรวจอีเมลและรหัสผ่าน ถ้าลืมรหัสผ่าน ตอนนี้ยังเปลี่ยนจากในแอพไม่ได้ ติดต่อผู้พัฒนาทาง GitHub</p></div></details>
<details data-p="windows"><summary>Windows ขึ้นว่าไม่พบ VCRUNTIME140_1.dll</summary><div><p>IngUn Notes ไม่ใช้ไฟล์นี้ เพราะรวมทุกอย่างไว้ในตัวแอพแล้ว ถ้าเห็นข้อความนี้ อาจเป็นของโปรแกรมอื่น หรือไฟล์ที่ไม่ได้ดาวน์โหลดจากหน้านี้</p></div></details>
<details data-p="linux"><summary>Linux ถามรหัสผ่านพวงกุญแจ หรือไม่มีพวงกุญแจ</summary><div><p>แอพเก็บกุญแจบัญชีใน Secret Service ของเดสก์ท็อป เช่น GNOME Keyring หรือ KWallet ถ้าเครื่องไม่มี แอพจะเก็บไว้ในโฟลเดอร์ของแอพที่อ่านได้เฉพาะผู้ใช้คนนั้น</p></div></details>
<details><summary>ย้ายโน้ตจาก Google Keep หรือ Apple Notes ได้ไหม</summary><div><p>รุ่นนี้ยังนำเข้าเองไม่ได้ คัดลอกข้อความมาวางในโน้ตใหม่ได้<span data-p="android"> หรือแชร์จากแอพนั้นมาที่ IngUn Notes</span></p></div></details>` },
en: { title: "Troubleshooting", sum: "When something does not work as you expect", body: `
<details><summary>The Google Drive button is missing, or says this build has no connection set up</summary><div><p>A build made without registering with Google cannot use Google Drive. Use the files from the download section of this site.</p></div></details>
<details><summary>Google says the app has not been verified</summary><div><p>While Google reviews the app, this warning can appear. Check that the app is called IngUn Notes, then press {{Advanced}} and {{Go to IngUn Notes}}. The permission is still its own files only.</p></div></details>
<details><summary>A sync failed and the cloud is red</summary><div><ul><li>No internet: the app tries again in a minute.</li><li>Google Drive is full: delete files in Drive or add space.</li><li>Your sign-in ran out, for example because you removed the permission in your Google account: the app disconnects by itself; connect again.</li></ul></div></details>
<details><summary>I cannot sign in to my IngUn account</summary><div><p>Check your email and password. A forgotten password cannot be changed in the app yet; contact the developer on GitHub.</p></div></details>
<details data-p="windows"><summary>Windows says VCRUNTIME140_1.dll was not found</summary><div><p>IngUn Notes does not use that file, because it brings everything it needs inside. If you see this message, it comes from another program or from a file that was not downloaded from this page.</p></div></details>
<details data-p="linux"><summary>Linux asks for a keyring password, or has no keyring</summary><div><p>The app keeps the keys to your accounts in the desktop's Secret Service, such as GNOME Keyring or KWallet. Without one, it keeps them in the app's folder, readable only by your user.</p></div></details>
<details><summary>Can I move notes from Google Keep or Apple Notes?</summary><div><p>This version cannot import them yet. Copy the text into a new note<span data-p="android">, or share it from that app to IngUn Notes</span>.</p></div></details>` } },
],
};
