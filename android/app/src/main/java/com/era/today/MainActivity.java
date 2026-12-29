package com.era.today;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.graphics.*;
import android.graphics.drawable.*;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.text.InputType;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.json.*;

public final class MainActivity extends Activity {
    private final int BG=0xff101116,PANEL=0xff191c23,SURFACE=0xff242832,LINE=0xff303541,TEXT=0xfff3f3f5,MUTED=0xffa2a9b8,ORANGE=0xffff8538,GREEN=0xff5fdfaa;
    private int routineDay=LocalDate.now().getDayOfWeek().getValue()-1;
    private boolean showCompleted=false;
    private TodayStore store; private LinearLayout root,content; private WebView web,hobbyWeb; private String page="Today";
    private boolean resumed; private ScrollView currentScroll;
    private ValueCallback<android.net.Uri[]> filePicker;
    private byte[] pendingExport;
    private Reminders.Kind pendingReminder;
    private static final int PICK_FILE=30, EXPORT_FILE=31, PROFILE_FILE=32;
    @Override public void onCreate(Bundle b) {
        super.onCreate(b); store=new TodayStore(this);Reminders.scheduleAll(this);
        show("Today"); route(getIntent()); checkUpdates(false);
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); route(i); }
    private void route(Intent i) {
        if(i!=null && "com.era.today.OPEN.DUMP".equals(i.getAction())) { show("Today"); dump(); }
        else if(i!=null && "com.era.today.OPEN.TODAY".equals(i.getAction())) show("Today");
        else if(i!=null && "com.era.today.OPEN.ERA".equals(i.getAction())) show("Era");
    }
    @Override protected void onResume() { super.onResume(); resumed=true; refreshCalendar(); }
    @Override protected void onPause() { resumed=false; super.onPause(); }
    @Override protected void onDestroy() { if(web!=null) web.destroy(); if(hobbyWeb!=null) hobbyWeb.destroy(); super.onDestroy(); }
    private void refreshCalendar() {
        if(!DeviceCalendar.allowed(this)) { store.clearCalendar(); TodayWidget.updateAll(this); if(page.equals("Today")) redraw(); return; }
        DeviceCalendar.WORK.execute(()->{
            DeviceCalendar.refresh(getApplicationContext()); TodayWidget.updateAll(getApplicationContext());
            runOnUiThread(()->{ if(resumed && !isFinishing() && page.equals("Today")) redraw(); });
        });
    }
    int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
    private LinearLayout vertical() { LinearLayout l=new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private LinearLayout horizontal() { LinearLayout l=new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); l.setGravity(Gravity.CENTER_VERTICAL);return l; }
    private GradientDrawable shape(int fill,int radius,int stroke) {
        GradientDrawable d=new GradientDrawable();d.setColor(fill);d.setCornerRadius(dp(radius));if(stroke!=0)d.setStroke(dp(1),stroke);return d;
    }
    private RippleDrawable tapBg(int fill,int radius,int stroke) {
        return new RippleDrawable(ColorStateList.valueOf(0x24ffffff),shape(fill,radius,stroke),shape(Color.WHITE,radius,0));
    }
    private TextView label(String text,int size,int color) {
        TextView v=new TextView(this);v.setText(text);v.setTextSize(size);v.setTextColor(color);v.setIncludeFontPadding(false);v.setLineSpacing(dp(2),1f);return v;
    }
    private TextView strong(String text,int size,int color) {
        TextView v=label(text,size,color);v.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));return v;
    }
    private void gap(LinearLayout l,int height) { View v=new View(this);l.addView(v,new LinearLayout.LayoutParams(1,dp(height))); }
    private void add(LinearLayout l,View v,int top) { LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(-1,-2);lp.topMargin=dp(top);l.addView(v,lp); }
    private void weighted(LinearLayout row,View v) {row.addView(v,new LinearLayout.LayoutParams(0,-2,1));}
    private LinearLayout card(LinearLayout parent,int top) {
        LinearLayout c=vertical();c.setBackground(shape(PANEL,18,LINE));c.setPadding(dp(16),dp(16),dp(16),dp(16));add(parent,c,top);return c;
    }
    private Button actionButton(String text,boolean primary,Runnable callback) {
        Button b=new Button(this);b.setText(text);b.setAllCaps(false);b.setTextSize(14);b.setTypeface(Typeface.create("sans-serif-medium",Typeface.NORMAL));
        b.setTextColor(primary?0xff18110b:TEXT);b.setBackground(tapBg(primary?ORANGE:SURFACE,12,primary?0:LINE));
        b.setStateListAnimator(null);b.setMinHeight(dp(48));b.setMinimumHeight(dp(48));b.setMinimumWidth(0);b.setPadding(dp(12),dp(10),dp(12),dp(10));b.setOnClickListener(v->callback.run());return b;
    }
    private Button button(String text,Runnable callback){return actionButton(text,false,callback);}
    private Button primary(String text,Runnable callback){return actionButton(text,true,callback);}
    private void split(LinearLayout parent,Button a,Button b,int top) {
        LinearLayout row=horizontal();weighted(row,a);View space=new View(this);row.addView(space,new LinearLayout.LayoutParams(dp(8),1));weighted(row,b);add(parent,row,top);
    }
    private void section(String title,String caption) {
        LinearLayout row=horizontal();weighted(row,strong(title,18,TEXT));if(caption!=null)row.addView(label(caption,12,MUTED));add(content,row,24);
    }
    private void show(String name) {
        page=name;
        if(web!=null && web.getParent()!=null) ((android.view.ViewGroup)web.getParent()).removeView(web);
        if(hobbyWeb!=null && hobbyWeb.getParent()!=null) ((android.view.ViewGroup)hobbyWeb.getParent()).removeView(hobbyWeb);
        root=vertical();root.setBackgroundColor(BG);currentScroll=null;
        if(android.os.Build.VERSION.SDK_INT>=35) root.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());
            android.graphics.Insets ime=insets.getInsets(WindowInsets.Type.ime());
            v.setPadding(bars.left,bars.top,bars.right,Math.max(bars.bottom,ime.bottom));return insets;
        });
        setContentView(root);
        if(android.os.Build.VERSION.SDK_INT>=35) root.requestApplyInsets();
        if(name.equals("Era")) showWeb();
        else if(name.equals("Hobbies")) showHobbies();
        else {
            ScrollView sc=new ScrollView(this);currentScroll=sc;sc.setFillViewport(true);sc.setClipToPadding(false);sc.setVerticalScrollBarEnabled(false);
            content=vertical();content.setPadding(dp(20),dp(18),dp(20),dp(24));sc.addView(content);
            root.addView(sc,new LinearLayout.LayoutParams(-1,0,1));
            if(name.equals("Today")) today();else if(name.equals("Routines")) routines();else inbox();
        }
        View line=new View(this);line.setBackgroundColor(LINE);root.addView(line,new LinearLayout.LayoutParams(-1,dp(1)));
        LinearLayout nav=horizontal();nav.setBackgroundColor(PANEL);nav.setPadding(dp(6),dp(6),dp(6),dp(5));
        String[] tabs={"Today","Routines","Inbox","Era","Hobbies"};
        for(int i=0;i<tabs.length;i++){
            String tab=tabs[i];boolean active=tab.equals(name);int color=active?ORANGE:MUTED;
            LinearLayout item=vertical();item.setGravity(Gravity.CENTER);item.setPadding(0,dp(7),0,dp(7));
            item.setBackground(tapBg(active?0xff30251f:Color.TRANSPARENT,12,0));item.setContentDescription(tab);item.setSelected(active);
            NavIcon icon=new NavIcon(this,i,color);item.addView(icon,new LinearLayout.LayoutParams(dp(24),dp(24)));
            gap(item,4);item.addView(strong(tab,11,color));item.setOnClickListener(v->show(tab));
            LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(60),1);lp.setMargins(dp(2),0,dp(2),0);nav.addView(item,lp);
        }
        root.addView(nav,new LinearLayout.LayoutParams(-1,-2));
    }
    private static final class NavIcon extends View {
        final int type,color;final Paint p=new Paint(Paint.ANTI_ALIAS_FLAG);
        NavIcon(Context c,int type,int color){super(c);this.type=type;this.color=color;}
        @Override protected void onDraw(Canvas c){super.onDraw(c);c.save();c.scale(getWidth()/24f,getHeight()/24f);
            p.setColor(color);p.setStyle(Paint.Style.STROKE);p.setStrokeWidth(1.8f);p.setStrokeCap(Paint.Cap.ROUND);p.setStrokeJoin(Paint.Join.ROUND);
            if(type==0){c.drawRoundRect(3,5,21,21,3,3,p);c.drawLine(3,10,21,10,p);c.drawLine(8,3,8,7,p);c.drawLine(16,3,16,7,p);c.drawLine(8,15,11,18,p);c.drawLine(11,18,16,13,p);}
            else if(type==1){for(int y:new int[]{6,12,18}){c.drawCircle(5,y,1.4f,p);c.drawLine(10,y,20,y,p);}}
            else if(type==2){Path path=new Path();path.moveTo(3,13);path.lineTo(6,5);path.lineTo(18,5);path.lineTo(21,13);path.lineTo(21,20);path.lineTo(3,20);path.close();c.drawPath(path,p);c.drawLine(3,13,8,13,p);c.drawLine(8,13,10,16,p);c.drawLine(10,16,14,16,p);c.drawLine(14,16,16,13,p);c.drawLine(16,13,21,13,p);}
            else if(type==4){c.drawCircle(12,12,8,p);c.drawLine(12,4,12,8,p);c.drawLine(12,16,12,20,p);c.drawLine(4,12,8,12,p);c.drawLine(16,12,20,12,p);c.drawCircle(12,12,2,p);}
            else {c.drawRoundRect(3,3,21,21,4,4,p);c.drawLine(7,8,17,8,p);c.drawLine(7,12,15,12,p);c.drawLine(7,16,17,16,p);}c.restore();
        }
    }
    private void showWeb() {
        if(web==null) web=createLocalWebView("index.html");
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
    }
    private void showHobbies() {
        if(hobbyWeb==null) hobbyWeb=createLocalWebView("hobbies.html?native=1");
        root.addView(hobbyWeb,new LinearLayout.LayoutParams(-1,0,1));
    }
    private WebView createLocalWebView(String entry) {
            WebView local=new WebView(this); local.getSettings().setJavaScriptEnabled(true); local.getSettings().setDomStorageEnabled(true);
            local.getSettings().setAllowFileAccess(false); local.getSettings().setAllowContentAccess(false);
            // Only bundled assets are loaded, served through a synthetic HTTPS origin.
            local.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req) {
                    if("era.local".equals(req.getUrl().getHost()) && "https".equals(req.getUrl().getScheme())) return false;
                    if(req.isForMainFrame() && "https".equals(req.getUrl().getScheme()))
                        try { startActivity(new Intent(Intent.ACTION_VIEW,req.getUrl())); } catch(ActivityNotFoundException ignored) {}
                    return true;
                }
                @Override public void onPageFinished(WebView view,String url) {
                    if("https://era.local/index.html".equals(url)) view.evaluateJavascript(
                        "window.download=(name,blob)=>blob.text().then(text=>EraNativeExport.save(name,text,blob.type)); var hobbyMenu=document.getElementById(\'hobbiesNav\'); if(hobbyMenu) hobbyMenu.style.display=\'none\';",null);
                }
                @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {
                    android.net.Uri uri=req.getUrl();
                    String path=uri.getPath();
                    if(!"https".equals(uri.getScheme())||!"era.local".equals(uri.getHost())||path==null||path.contains("..")) return new WebResourceResponse("text/plain","UTF-8",403,"Blocked",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0]));
                    if(path.equals("/")) path="/index.html";
                    try {
                        String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".json")?"application/json":path.endsWith(".webmanifest")?"application/manifest+json":"text/html";
                        return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));
                    } catch(java.io.IOException e) { return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0])); }
                }
            });
            local.setWebChromeClient(new WebChromeClient() {
                @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params) {
                    if(filePicker!=null) filePicker.onReceiveValue(null);
                    filePicker=callback;
                    try { startActivityForResult(params.createIntent(),PICK_FILE); }
                    catch(ActivityNotFoundException ex) { filePicker.onReceiveValue(null);filePicker=null; }
                    return true;
                }
            });
            // Only the local, bundled application can access this export bridge.
            local.addJavascriptInterface(new Object() {
                @JavascriptInterface public void save(String name,String data,String mime) {
                    runOnUiThread(()->saveWebExport(name,data,mime));
                }
            },"EraNativeExport");
        local.loadUrl("https://era.local/"+entry);
        return local;
    }
    private void saveWebExport(String name,String data,String mime) {
        if(pendingExport!=null) return;
        if(!name.matches("[a-zA-Z0-9._-]{1,100}") || !("application/json".equals(mime)||"text/csv".equals(mime))) return;
        pendingExport=data.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name);
        try { startActivityForResult(i,EXPORT_FILE); } catch(ActivityNotFoundException ex) {pendingExport=null;Toast.makeText(this,"No file picker available.",Toast.LENGTH_SHORT).show();}
    }
    @Override protected void onActivityResult(int request,int result,Intent data) {
        super.onActivityResult(request,result,data);
        if(request==PICK_FILE && filePicker!=null) {
            filePicker.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result,data)); filePicker=null;
        } else if(request==PROFILE_FILE && result==RESULT_OK && data!=null && data.getData()!=null) {
            importProfile(data.getData());
        } else if(request==EXPORT_FILE) {
            byte[] bytes=pendingExport; pendingExport=null;
            if(result==RESULT_OK && data!=null && data.getData()!=null && bytes!=null) {
                try(java.io.OutputStream out=getContentResolver().openOutputStream(data.getData())) {
                    if(out==null) throw new java.io.IOException("No output"); out.write(bytes);
                    Toast.makeText(this,"Export saved",Toast.LENGTH_SHORT).show();
                } catch(java.io.IOException e) { Toast.makeText(this,"Could not save export.",Toast.LENGTH_LONG).show(); }
            }
        }
    }
    private void title(String text) { add(content,strong(text,30,TEXT),0); }
    private void importPicker() {
        Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
        try{startActivityForResult(pick,PROFILE_FILE);}catch(ActivityNotFoundException e){Toast.makeText(this,"No file picker available",Toast.LENGTH_SHORT).show();}
    }
    private void resetDay() {
        new AlertDialog.Builder(this).setTitle("Reset remaining day?").setMessage("Completed tasks and fixed events stay in place. Unfinished flexible routines move to available times.")
            .setPositiveButton("Reset",(d,w)->{store.reset();changed();}).setNegativeButton("Cancel",null).show();
    }
    private void today() {
        LinearLayout brand=horizontal();weighted(brand,strong("era.",23,ORANGE));
        TextView more=strong("⋯",27,MUTED);more.setGravity(Gravity.CENTER);more.setContentDescription("Planner options");more.setBackground(tapBg(SURFACE,12,LINE));brand.addView(more,new LinearLayout.LayoutParams(dp(48),dp(44)));
        more.setOnClickListener(v->{PopupMenu menu=new PopupMenu(this,more);menu.getMenu().add("Planner settings");menu.getMenu().add("Check for updates");if(store.floor(TodayStore.today())>0)menu.getMenu().add("Restore usual times");menu.setOnMenuItemClickListener(item->{String t=item.getTitle().toString();if(t.equals("Planner settings"))settings();else if(t.equals("Check for updates"))checkUpdates(true);else{store.restoreTimes();changed();}return true;});menu.show();});
        add(content,brand,0);
        add(content,strong(LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE")),34,TEXT),20);
        add(content,label(LocalDate.now().format(DateTimeFormatter.ofPattern("MMMM d, yyyy")),15,MUTED),4);
        List<Planner.Block> blocks=store.plan();int now=Planner.minute(LocalTime.now());
        int total=0,done=0,laterCount=0;for(Planner.Block b:blocks)if(!b.calendar){total++;if(b.done)done++;if(b.unscheduled()&&!b.done)laterCount++;}
        Planner.Block focus=Planner.focus(blocks,now);
        if(total==0 && store.routines().isEmpty()){
            LinearLayout empty=card(content,22);add(empty,strong("Make today yours",22,TEXT),0);
            add(empty,label("Import your personal schedule or build a routine to see your daily focus here.",14,MUTED),8);
            add(empty,primary("Import weekly plan",this::importPicker),18);add(empty,button("Create a routine",()->editRoutine(null,null)),8);
        }else{
            LinearLayout progress=card(content,20);
            LinearLayout top=horizontal();weighted(top,strong("Daily progress",14,MUTED));top.addView(strong(total==0?"No routines":done+"/"+total+" complete",14,GREEN));add(progress,top,0);
            ProgressBar bar=new ProgressBar(this,null,android.R.attr.progressBarStyleHorizontal);
            bar.setMax(Math.max(1,total));bar.setProgress(done);bar.setProgressTintList(ColorStateList.valueOf(ORANGE));bar.setProgressBackgroundTintList(ColorStateList.valueOf(SURFACE));LinearLayout.LayoutParams bp=new LinearLayout.LayoutParams(-1,dp(7));bp.topMargin=dp(12);progress.addView(bar,bp);
            LinearLayout focusCard=vertical();focusCard.setPadding(dp(18),dp(16),dp(18),dp(16));focusCard.setBackground(shape(0xff292018,20,0xff5b3c2a));add(content,focusCard,12);
            String header=focus==null?"TODAY":focus.start>now?"UP NEXT":focus.fixed?"RIGHT NOW":"CURRENT FOCUS";
            add(focusCard,strong(header,11,ORANGE),0);
            add(focusCard,strong(focus==null?(laterCount>0?"Review your remaining tasks":"You're all set for now"):focus.title,23,TEXT),8);
            if(focus!=null){
                add(focusCard,label(Planner.time(focus.start)+"  –  "+Planner.time(focus.end)+(focus.calendar?"  ·  Calendar":""),13,MUTED),8);
                if(!focus.calendar)add(focusCard,primary("Mark complete",()->{store.mark(TodayStore.today(),focus.id,true);changed();}),16);
            }
        }
        split(content,button("+ Brain dump",this::dump),button("Reset day",this::resetDay),12);
        boolean allowed=DeviceCalendar.allowed(this),fresh=allowed&&store.calendarFetched()>0&&System.currentTimeMillis()-store.calendarFetched()<45*60000L;
        LinearLayout sync=horizontal();TextView calendarLabel=label(allowed?(fresh?"●  Calendar synced":"●  Calendar not refreshed"):"○  Connect calendar",12,fresh?GREEN:MUTED);weighted(sync,calendarLabel);
        TextView refresh=strong(allowed?"Refresh":"Connect",13,ORANGE);refresh.setGravity(Gravity.CENTER);refresh.setMinHeight(dp(48));refresh.setMinWidth(dp(70));sync.addView(refresh);
        refresh.setOnClickListener(v->{if(allowed)refreshCalendar();else requestPermissions(new String[]{Manifest.permission.READ_CALENDAR},22);});add(content,sync,6);
        section("Your timeline",laterCount>0?laterCount+" for later":null);
        if(blocks.isEmpty())add(content,label("Nothing on the schedule yet.",14,MUTED),12);
        boolean later=false;int hiddenDone=0;
        for(Planner.Block b:blocks){
            if(b.done&&!showCompleted){hiddenDone++;continue;}
            if(b.unscheduled()&&!later){section("Later / all-day",null);later=true;}
            timelineRow(b,focus==b,now);
        }
        if(done>0){add(content,button(showCompleted?"Hide completed ("+done+")":"Show completed ("+hiddenDone+")",()->{showCompleted=!showCompleted;show(page);}),12);}
        for(Planner.Routine r:store.routines())if(store.skipped(TodayStore.today()).contains(r.id))add(content,button("Restore today: "+r.title,()->{store.setSkipped(r.id,false);changed();}),10);
    }
    private void timelineRow(Planner.Block b,boolean focused,int now){
        LinearLayout row=horizontal();row.setGravity(Gravity.TOP);add(content,row,10);
        LinearLayout times=vertical();times.setPadding(0,dp(11),dp(5),0);
        times.addView(strong(b.unscheduled()?"Later":Planner.time(b.start),12,focused?ORANGE:MUTED));
        if(!b.unscheduled()){gap(times,4);times.addView(label(Planner.time(b.end),11,MUTED));}row.addView(times,new LinearLayout.LayoutParams(dp(76),-2));
        LinearLayout box=horizontal();box.setPadding(dp(12),dp(12),dp(8),dp(12));box.setBackground(shape(focused?0xff292018:PANEL,14,focused?0xff5b3c2a:LINE));
        LinearLayout copy=vertical();TextView title=strong(b.title,15,b.done?MUTED:TEXT);if(b.done)title.setPaintFlags(title.getPaintFlags()|Paint.STRIKE_THRU_TEXT_FLAG);copy.addView(title);
        gap(copy,5);String meta=b.calendar?"Calendar · fixed":b.done?"Completed":b.fixed?"Fixed commitment":b.unscheduled()?"Unscheduled":(b.end-b.start)+" min";
        copy.addView(label(meta,12,b.calendar?0xffa3b3e9:MUTED));weighted(box,copy);
        if(!b.calendar){
            TextView check=strong(b.done?"✓":"○",24,b.done?GREEN:MUTED);check.setGravity(Gravity.CENTER);check.setBackground(tapBg(Color.TRANSPARENT,12,0));check.setContentDescription((b.done?"Undo ":"Complete ")+b.title);
            box.addView(check,new LinearLayout.LayoutParams(dp(48),dp(48)));check.setOnClickListener(v->{store.mark(TodayStore.today(),b.id,!b.done);changed();});
            copy.setOnLongClickListener(v->{new AlertDialog.Builder(this).setTitle("Skip "+b.title+" today?").setMessage("Your weekly routine will stay unchanged.").setPositiveButton("Skip today",(d,w)->{store.setSkipped(b.id,true);changed();}).setNegativeButton("Cancel",null).show();return true;});
        }
        row.addView(box,new LinearLayout.LayoutParams(0,-2,1));
    }
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grants) {
        super.onRequestPermissionsResult(code,perms,grants); if(code==22) {show(page);refreshCalendar();}
        else if(code==23) {
            Reminders.Kind k=pendingReminder;pendingReminder=null;
            if(k!=null&&Reminders.allowed(this)) Reminders.set(this,k,true,Reminders.minute(this,k));
            else if(k!=null) Toast.makeText(this,"Notifications are off for Era. Turn them on in Android settings.",Toast.LENGTH_LONG).show();
            redraw();
        }
    }
    private void redraw(){int offset=currentScroll==null?0:currentScroll.getScrollY();show(page);if(currentScroll!=null){ScrollView scroll=currentScroll;scroll.post(()->scroll.scrollTo(0,offset));}}
    private void changed() { TodayWidget.updateAll(this); redraw(); }
    private void setReminder(Reminders.Kind k,boolean on) {
        if(!on||Reminders.allowed(this)) {Reminders.set(this,k,on,Reminders.minute(this,k));redraw();return;}
        if(android.os.Build.VERSION.SDK_INT>=33&&checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS)!=android.content.pm.PackageManager.PERMISSION_GRANTED) {
            pendingReminder=k;requestPermissions(new String[]{Manifest.permission.POST_NOTIFICATIONS},23);return;
        }
        Toast.makeText(this,"Notifications are off for Era. Turn them on in Android settings.",Toast.LENGTH_LONG).show();redraw();
    }
    private void reminders() {
        section("Daily reminders",null);LinearLayout box=card(content,12);
        add(box,label("Off until you turn them on. They can ring a few minutes late when the phone is asleep.",13,MUTED),0);
        for(Reminders.Kind k:Reminders.Kind.values()) {
            boolean on=Reminders.on(this,k);int at=Reminders.minute(this,k);
            LinearLayout row=horizontal(),copy=vertical();copy.addView(strong(k.title,15,TEXT));gap(copy,4);copy.addView(label(k.days==127?"Every day":"Monday to Saturday",12,MUTED));weighted(row,copy);
            Button time=button(Planner.time(at),()->new TimePickerDialog(this,(v,h,m)->{Reminders.set(this,k,Reminders.on(this,k),h*60+m);redraw();},at/60,at%60,android.text.format.DateFormat.is24HourFormat(this)).show());
            time.setContentDescription("Change time for "+k.title+", now "+Planner.time(at));row.addView(time);
            Switch sw=new Switch(this);sw.setChecked(on);sw.setMinHeight(dp(48));sw.setPadding(dp(12),0,0,0);sw.setContentDescription(k.title+" reminder");sw.setOnCheckedChangeListener((v,checked)->setReminder(k,checked));row.addView(sw);
            add(box,row,14);
        }
    }
    private void routines() {
        title("Routines");add(content,label("Build your week around what matters.",14,MUTED),8);
        split(content,primary("+ Add routine",()->editRoutine(null,null)),button("Import plan",this::importPicker),20);
        LinearLayout week=horizontal();String[] days={"M","T","W","T","F","S","S"};String[] full={"Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"};
        for(int i=0;i<7;i++){final int day=i;TextView chip=strong(days[i],14,i==routineDay?BG:MUTED);chip.setGravity(Gravity.CENTER);chip.setBackground(tapBg(i==routineDay?ORANGE:PANEL,10,i==routineDay?0:LINE));chip.setContentDescription(full[i]);chip.setSelected(i==routineDay);chip.setOnClickListener(v->{routineDay=day;show(page);});LinearLayout.LayoutParams lp=new LinearLayout.LayoutParams(0,dp(46),1);lp.setMargins(dp(2),0,dp(2),0);week.addView(chip,lp);}add(content,week,20);
        List<Planner.Routine> all=store.routines(),items=new ArrayList<>();for(Planner.Routine r:all)if((r.days&(1<<routineDay))!=0)items.add(r);items.sort(Comparator.comparingInt(r->r.preferred));
        section(full[routineDay],items.size()+" routines");
        if(items.isEmpty()){LinearLayout empty=card(content,12);add(empty,strong("No routines for this day",18,TEXT),0);add(empty,label("Add one or import a weekly plan to get started.",14,MUTED),8);
          if(all.isEmpty())add(empty,button("Start with a workweek template",()->{
            List<Planner.Routine> r=new ArrayList<>();
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Work",31,480,540,true));
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Morning routine",127,420,30,false));
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Evening wind-down",127,1260,30,false));store.saveRoutines(r);changed();
          }),15);}
        for(Planner.Routine r:items){LinearLayout card=card(content,10);card.setBackground(tapBg(PANEL,16,LINE));LinearLayout row=horizontal();LinearLayout copy=vertical();copy.addView(strong(r.title,16,TEXT));gap(copy,6);copy.addView(label(Planner.time(r.preferred)+" · "+r.duration+"m · "+(r.fixed?"Fixed":r.priority==2?"High priority":r.priority==0?"Optional":"Flexible"),12,MUTED));weighted(row,copy);row.addView(strong("›",24,ORANGE));card.addView(row);card.setOnClickListener(v->editRoutine(r,null));}
        reminders();
        add(content,button("Planner settings",this::settings),20);
    }
    private void importProfile(android.net.Uri uri) {
        try(java.io.InputStream in=getContentResolver().openInputStream(uri)) {
            if(in==null) throw new java.io.IOException("File unavailable");
            java.io.ByteArrayOutputStream out=new java.io.ByteArrayOutputStream(); byte[] buf=new byte[4096]; int n;
            while((n=in.read(buf))!=-1){if(out.size()+n>262144)throw new java.io.IOException("File too large");out.write(buf,0,n);}
            JSONObject json=new JSONObject(out.toString("UTF-8")); if(json.getInt("version")!=1)throw new IllegalArgumentException();
            JSONArray arr=json.getJSONArray("routines"); if(arr.length()>250)throw new IllegalArgumentException();
            List<Planner.Routine> imported=new ArrayList<>();Set<String> ids=new HashSet<>();
            for(int i=0;i<arr.length();i++){JSONObject j=arr.getJSONObject(i);String id=j.getString("id");if(id.isEmpty()||!ids.add(id))throw new IllegalArgumentException();
                imported.add(new Planner.Routine(id,j.getString("title"),j.getInt("days"),j.getInt("start"),j.getInt("duration"),j.getBoolean("fixed"),j.optInt("priority",1),j.optInt("latestEnd",1440)));}
            int end=json.optInt("deadline",1320),buffer=json.optInt("buffer",10);
            if(end<1||end>1440||buffer<0||buffer>60)throw new IllegalArgumentException();
            new AlertDialog.Builder(this).setTitle("Import "+imported.size()+" weekly routines?").setMessage("This replaces the recurring plan, not your existing Era fitness history or brain dump inbox.").setPositiveButton("Import",(d,w)->{store.saveRoutines(imported);store.settings(end,buffer);changed();}).setNegativeButton("Cancel",null).show();
        } catch(Exception e) {Toast.makeText(this,"Invalid or unreadable Era plan file",Toast.LENGTH_LONG).show();}
    }
    private EditText input(String text,int type) {
        EditText e=new EditText(this); e.setText(text); e.setTextColor(TEXT); e.setInputType(type); e.setPadding(dp(12),dp(12),dp(12),dp(12));e.setBackground(shape(SURFACE,12,LINE));return e;
    }
    private LinearLayout dialogBody() { LinearLayout l=vertical(); l.setPadding(dp(20),dp(8),dp(20),dp(12)); return l; }
    private int parseTime(String value) {
        String[] p=value.trim().split(":"); if(p.length!=2) throw new IllegalArgumentException();
        int h=Integer.parseInt(p[0]),m=Integer.parseInt(p[1]); if(h<0||h>23||m<0||m>59) throw new IllegalArgumentException(); return h*60+m;
    }
    private String hhmm(int min) { return String.format(Locale.ROOT,"%02d:%02d",min/60,min%60); }
    private void editRoutine(Planner.Routine original,String note) {
        LinearLayout body=dialogBody();
        EditText name=input(original==null?(note==null?"":note):original.title,InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_CAP_SENTENCES); name.setHint("Task name"); body.addView(name);
        body.addView(label("Preferred time (24-hour HH:mm)",14,MUTED));
        EditText time=input(hhmm(original==null?18*60:original.preferred),InputType.TYPE_CLASS_TEXT); body.addView(time);
        body.addView(label("Duration in minutes",14,MUTED));
        EditText duration=input(String.valueOf(original==null?30:original.duration),InputType.TYPE_CLASS_NUMBER); body.addView(duration);
        body.addView(label("Latest finish (24-hour HH:mm, 24:00 means midnight)",14,MUTED));
        EditText latest=input(hhmm(original==null?1440:original.latestEnd),InputType.TYPE_CLASS_TEXT);body.addView(latest);
        body.addView(label("Priority (high tasks get first choice of time)",14,MUTED));
        Spinner priority=new Spinner(this);priority.setAdapter(new ArrayAdapter<String>(this,android.R.layout.simple_spinner_dropdown_item,new String[]{"Optional","Normal","High"}));priority.setSelection(original==null?1:original.priority);body.addView(priority);
        CheckBox fixed=new CheckBox(this); fixed.setText("Fixed commitment"); fixed.setChecked(original!=null&&original.fixed); body.addView(fixed);
        CheckBox[] days=new CheckBox[7]; String[] labels={"Mon","Tue","Wed","Thu","Fri","Sat","Sun"};
        for(int i=0;i<7;i++) {days[i]=new CheckBox(this);days[i].setText(labels[i]);days[i].setChecked(((original==null?(1<<routineDay):original.days)&(1<<i))!=0);body.addView(days[i]);}
        ScrollView scroll=new ScrollView(this);scroll.addView(body);
        AlertDialog.Builder builder=new AlertDialog.Builder(this).setTitle(original==null?"Add routine":"Edit routine").setView(scroll).setPositiveButton("Save",null).setNegativeButton("Cancel",null);
        if(original!=null) builder.setNeutralButton("Delete",(d,w)->new AlertDialog.Builder(this).setMessage("Delete this recurring routine?").setPositiveButton("Delete",(dd,ww)->{List<Planner.Routine> list=store.routines();list.removeIf(r->r.id.equals(original.id));store.saveRoutines(list);changed();}).setNegativeButton("Cancel",null).show());
        AlertDialog dialog=builder.create(); dialog.show();
        dialog.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{
            try {
                int mask=0; for(int i=0;i<7;i++) if(days[i].isChecked()) mask|=1<<i;
                Planner.Routine r=new Planner.Routine(original==null?UUID.randomUUID().toString():original.id,name.getText().toString().trim(),mask,parseTime(time.getText().toString()),Integer.parseInt(duration.getText().toString()),fixed.isChecked(),priority.getSelectedItemPosition(),latest.getText().toString().trim().equals("24:00")?1440:parseTime(latest.getText().toString()));
                List<Planner.Routine> list=store.routines(); if(original!=null) list.removeIf(x->x.id.equals(original.id));list.add(r);store.saveRoutines(list);dialog.dismiss();changed();
            } catch(IllegalArgumentException e) { Toast.makeText(this,"Enter a title, days, valid time and duration within the day.",Toast.LENGTH_LONG).show(); }
        });
    }
    private void settings() {
        LinearLayout body=dialogBody(); body.addView(label("End of flexible day (HH:mm)",14,MUTED));
        EditText end=input(hhmm(store.deadline()),InputType.TYPE_CLASS_TEXT);body.addView(end);
        body.addView(label("Transition buffer (minutes)",14,MUTED));
        EditText buffer=input(""+store.buffer(),InputType.TYPE_CLASS_NUMBER);body.addView(buffer);
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Planner settings").setView(body).setPositiveButton("Save",null).setNegativeButton("Cancel",null).create();d.show();
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{try{
            int b=Integer.parseInt(buffer.getText().toString());if(b<0||b>60)throw new IllegalArgumentException();
            store.settings(parseTime(end.getText().toString()),b);d.dismiss();changed();
        }catch(IllegalArgumentException e){Toast.makeText(this,"Use a valid time and a 0–60 minute buffer.",Toast.LENGTH_SHORT).show();}});
    }
    private void dump() {
        EditText e=input("",InputType.TYPE_CLASS_TEXT|InputType.TYPE_TEXT_FLAG_MULTI_LINE); e.setHint("Get it out of your head…"); e.setMinLines(3);
        LinearLayout body=dialogBody();body.addView(e);
        AlertDialog d=new AlertDialog.Builder(this).setTitle("Brain dump").setView(body).setPositiveButton("Save to inbox",null).setNegativeButton("Cancel",null).create();
        d.getWindow(); d.show();e.requestFocus();d.getWindow().setSoftInputMode(WindowManager.LayoutParams.SOFT_INPUT_STATE_ALWAYS_VISIBLE);
        d.getButton(AlertDialog.BUTTON_POSITIVE).setOnClickListener(v->{String s=e.getText().toString().trim();if(s.isEmpty()){e.setError("Enter an idea or task");return;}store.brainDump(s);d.dismiss();Toast.makeText(this,"Saved. Back to your focus.",Toast.LENGTH_SHORT).show();});
    }
    private void inbox() {
        title("Brain dump");add(content,label("Save a thought without leaving your current focus.",14,MUTED),8);
        add(content,primary("+ Capture a thought",this::dump),20);
        JSONArray arr=store.inbox();section("Inbox",arr.length()+" notes");
        if(arr.length()==0){LinearLayout empty=card(content,12);empty.addView(strong("Nothing to sort out yet",18,TEXT));add(empty,label("Ideas and reminders you capture will appear here.",14,MUTED),8);}
        for(int i=arr.length()-1;i>=0;i--){JSONObject j=arr.optJSONObject(i);if(j==null)continue;String note=j.optString("text"),id=j.optString("id");LinearLayout c=card(content,12);add(c,strong(note,17,TEXT),0);add(c,label(j.optString("date"),12,MUTED),8);split(c,button("Make routine",()->editRoutine(null,note)),button("Archive",()->{store.removeNote(id);changed();}),12);}
    }
    private void checkUpdates(boolean manual){UpdateChecker.check(this,manual);}
}
