package com.era.today;

import android.Manifest;
import android.app.*;
import android.content.*;
import android.graphics.Color;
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
    private final int BG=0xff0d0f13,PANEL=0xff171a21,TEXT=0xfff5f5f7,MUTED=0xffaab0bd,ORANGE=0xffff8538,GREEN=0xff5fdfaa;
    private TodayStore store; private LinearLayout root,content; private WebView web; private String page="Today";
    private boolean resumed;
    private ValueCallback<android.net.Uri[]> filePicker;
    private byte[] pendingExport;
    private static final int PICK_FILE=30, EXPORT_FILE=31, PROFILE_FILE=32;
    @Override public void onCreate(Bundle b) {
        super.onCreate(b); store=new TodayStore(this);
        show("Today"); route(getIntent());
    }
    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); setIntent(i); route(i); }
    private void route(Intent i) {
        if(i!=null && "com.era.today.OPEN.DUMP".equals(i.getAction())) { show("Today"); dump(); }
        else if(i!=null && "com.era.today.OPEN.TODAY".equals(i.getAction())) show("Today");
    }
    @Override protected void onResume() { super.onResume(); resumed=true; refreshCalendar(); }
    @Override protected void onPause() { resumed=false; super.onPause(); }
    @Override protected void onDestroy() { if(web!=null) web.destroy(); super.onDestroy(); }
    private void refreshCalendar() {
        if(!DeviceCalendar.allowed(this)) { store.clearCalendar(); TodayWidget.updateAll(this); if(page.equals("Today")) show(page); return; }
        DeviceCalendar.WORK.execute(()->{
            DeviceCalendar.refresh(getApplicationContext()); TodayWidget.updateAll(getApplicationContext());
            runOnUiThread(()->{ if(resumed && !isFinishing() && page.equals("Today")) show(page); });
        });
    }
    int dp(int n) { return Math.round(n*getResources().getDisplayMetrics().density); }
    private LinearLayout vertical() { LinearLayout l=new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l; }
    private TextView label(String text,int size,int color) {
        TextView v=new TextView(this); v.setText(text); v.setTextSize(size); v.setTextColor(color); v.setPadding(0,dp(5),0,dp(5)); return v;
    }
    private Button button(String text,Runnable callback) {
        Button b=new Button(this); b.setText(text); b.setAllCaps(false); b.setTextColor(TEXT); b.setOnClickListener(v->callback.run()); return b;
    }
    private void show(String name) {
        page=name;
        if(web!=null && web.getParent()!=null) ((android.view.ViewGroup)web.getParent()).removeView(web);
        root=vertical(); root.setBackgroundColor(BG);
        if(android.os.Build.VERSION.SDK_INT>=35) root.setOnApplyWindowInsetsListener((v,insets)->{
            android.graphics.Insets bars=insets.getInsets(WindowInsets.Type.systemBars());
            v.setPadding(bars.left,bars.top,bars.right,bars.bottom); return insets;
        });
        setContentView(root);
        if(android.os.Build.VERSION.SDK_INT>=35) root.requestApplyInsets();
        LinearLayout nav=new LinearLayout(this);
        for(String tab:new String[]{"Today","Routines","Inbox","Era"}) {
            Button b=button(tab,()->show(tab)); if(tab.equals(name)) b.setTextColor(ORANGE);
            nav.addView(b,new LinearLayout.LayoutParams(0,dp(56),1));
        }
        root.addView(nav);
        if(name.equals("Era")) { showWeb(); return; }
        ScrollView sc=new ScrollView(this); content=vertical(); content.setPadding(dp(16),dp(8),dp(16),dp(24)); sc.addView(content);
        root.addView(sc,new LinearLayout.LayoutParams(-1,0,1));
        if(name.equals("Today")) today();
        else if(name.equals("Routines")) routines();
        else inbox();
    }
    private void showWeb() {
        if(web==null) {
            web=new WebView(this); web.getSettings().setJavaScriptEnabled(true); web.getSettings().setDomStorageEnabled(true);
            web.getSettings().setAllowFileAccess(false); web.getSettings().setAllowContentAccess(false);
            // Only bundled assets are loaded, served through a synthetic HTTPS origin.
            web.setWebViewClient(new WebViewClient() {
                @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest req) {
                    if("era.local".equals(req.getUrl().getHost()) && "https".equals(req.getUrl().getScheme())) return false;
                    if(req.isForMainFrame() && "https".equals(req.getUrl().getScheme()))
                        try { startActivity(new Intent(Intent.ACTION_VIEW,req.getUrl())); } catch(ActivityNotFoundException ignored) {}
                    return true;
                }
                @Override public void onPageFinished(WebView view,String url) {
                    if("https://era.local/index.html".equals(url)) view.evaluateJavascript(
                        "window.download=(name,blob)=>blob.text().then(text=>EraNativeExport.save(name,text,blob.type));",null);
                }
                @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest req) {
                    android.net.Uri uri=req.getUrl();
                    String path=uri.getPath();
                    if(!"https".equals(uri.getScheme())||!"era.local".equals(uri.getHost())||path==null||path.contains("..")) return null;
                    if(path.equals("/")) path="/index.html";
                    try {
                        String mime=path.endsWith(".js")?"application/javascript":path.endsWith(".css")?"text/css":path.endsWith(".svg")?"image/svg+xml":path.endsWith(".json")?"application/json":path.endsWith(".webmanifest")?"application/manifest+json":"text/html";
                        return new WebResourceResponse(mime,"UTF-8",getAssets().open(path.substring(1)));
                    } catch(java.io.IOException e) { return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",Collections.emptyMap(),new java.io.ByteArrayInputStream(new byte[0])); }
                }
            });
            web.setWebChromeClient(new WebChromeClient() {
                @Override public boolean onShowFileChooser(WebView view,ValueCallback<android.net.Uri[]> callback,FileChooserParams params) {
                    if(filePicker!=null) filePicker.onReceiveValue(null);
                    filePicker=callback;
                    try { startActivityForResult(params.createIntent(),PICK_FILE); }
                    catch(ActivityNotFoundException ex) { filePicker.onReceiveValue(null);filePicker=null; }
                    return true;
                }
            });
            // Only the local, bundled application can access this export bridge.
            web.addJavascriptInterface(new Object() {
                @JavascriptInterface public void save(String name,String data,String mime) {
                    runOnUiThread(()->saveWebExport(name,data,mime));
                }
            },"EraNativeExport");
            web.loadUrl("https://era.local/index.html");
        }
        root.addView(web,new LinearLayout.LayoutParams(-1,0,1));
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
    private void title(String text) { content.addView(label(text,25,TEXT)); }
    private void today() {
        title(LocalDate.now().format(DateTimeFormatter.ofPattern("EEEE, MMMM d")));
        List<Planner.Block> blocks=store.plan(); int now=Planner.minute(LocalTime.now());
        int total=0,done=0; for(Planner.Block b:blocks) if(!b.calendar) { total++; if(b.done) done++; }
        content.addView(label(done+" of "+total+" routine tasks complete",14,GREEN));
        Planner.Block focus=Planner.focus(blocks,now);
        TextView f=label(focus==null?(total==0?"Add your first routine":"Nothing else scheduled right now"):
            (focus.start<=now?"Focus now: ":"Up next: ")+focus.title,20,ORANGE);
        f.setBackgroundColor(PANEL); f.setPadding(dp(12),dp(12),dp(12),dp(12)); content.addView(f);
        content.addView(button("Brain dump",this::dump));
        content.addView(button("Reset remaining day",()->{
            new AlertDialog.Builder(this).setTitle("Reset remaining day?").setMessage("Keep completed tasks and fixed calendar events. Find the next available slots for unfinished routines; ones that do not fit stay in Later.")
                .setPositiveButton("Reset",(d,w)->{store.reset(); changed();}).setNegativeButton("Cancel",null).show();
        }));
        if(store.floor(TodayStore.today())>0) content.addView(button("Restore usual times",()->{store.restoreTimes();changed();}));
        if(!DeviceCalendar.allowed(this)) {
            content.addView(label("Optional: connect your phone's synced Google Calendar. Era only reads visible busy events.",14,MUTED));
            content.addView(button("Connect calendar",()->requestPermissions(new String[]{Manifest.permission.READ_CALENDAR},22)));
        } else {
            boolean fresh=store.calendarFetched()>0 && System.currentTimeMillis()-store.calendarFetched()<45*60000L;
            content.addView(label(fresh?"Calendar synced from this phone":"Calendar not refreshed yet; cached events may be incomplete",13,MUTED));
            content.addView(button("Refresh calendar",this::refreshCalendar));
        }
        boolean later=false;
        for(Planner.Block b:blocks) {
            if(b.unscheduled()&&!later) {content.addView(label("Later / all-day",18,ORANGE));later=true;}
            if(b.calendar) { content.addView(label((b.unscheduled()?"":Planner.time(b.start)+" · ")+b.title+" · Calendar",15,MUTED)); continue; }
            CheckBox check=new CheckBox(this); check.setText((b.unscheduled()?"Later":Planner.time(b.start))+" · "+b.title+(b.fixed?" · fixed":""));
            check.setTextColor(TEXT); check.setMinHeight(dp(48)); check.setChecked(b.done);
            check.setOnCheckedChangeListener((v,on)->{store.mark(TodayStore.today(),b.id,on);changed();});
            check.setOnLongClickListener(v->{new AlertDialog.Builder(this).setTitle("Skip "+b.title+" today?").setMessage("Your weekly routine will stay unchanged.").setPositiveButton("Skip today",(d,w)->{store.setSkipped(b.id,true);changed();}).setNegativeButton("Cancel",null).show();return true;});
            content.addView(check);
        }
        if(!store.skipped(TodayStore.today()).isEmpty()) for(Planner.Routine r:store.routines()) if(store.skipped(TodayStore.today()).contains(r.id))
            content.addView(button("Restore today: "+r.title,()->{store.setSkipped(r.id,false);changed();}));
        if(total==0) content.addView(button("Set up routines",()->show("Routines")));
    }
    @Override public void onRequestPermissionsResult(int code,String[] perms,int[] grants) {
        super.onRequestPermissionsResult(code,perms,grants); if(code==22) {show(page);refreshCalendar();}
    }
    private void changed() { TodayWidget.updateAll(this); show(page); }
    private void routines() {
        title("Weekly routines");
        content.addView(label("Choose your days, preferred time and duration. Fixed blocks never move; flexible blocks fit around them.",14,MUTED));
        content.addView(button("+ Add routine",()->editRoutine(null,null)));
        content.addView(button("Planner settings",this::settings));
        content.addView(button("Import weekly plan (JSON)",()->{
            Intent pick=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");
            try {startActivityForResult(pick,PROFILE_FILE);} catch(ActivityNotFoundException e){Toast.makeText(this,"No file picker available",Toast.LENGTH_SHORT).show();}
        }));
        if(store.routines().isEmpty()) content.addView(button("Start with a workweek template",()->{
            List<Planner.Routine> r=new ArrayList<>();
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Work",31,480,540,true));
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Morning routine",127,420,30,false));
            r.add(new Planner.Routine(UUID.randomUUID().toString(),"Evening wind-down",127,1260,30,false));
            store.saveRoutines(r); changed();
        }));
        for(Planner.Routine r:store.routines()) {
            Button b=button(r.title+" · "+Planner.time(r.preferred)+" · "+r.duration+" min"+(r.fixed?" · fixed":""),()->editRoutine(r,null));
            content.addView(b);
        }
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
        EditText e=new EditText(this); e.setText(text); e.setTextColor(TEXT); e.setInputType(type); return e;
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
        for(int i=0;i<7;i++) {days[i]=new CheckBox(this);days[i].setText(labels[i]);days[i].setChecked(((original==null?31:original.days)&(1<<i))!=0);body.addView(days[i]);}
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
        title("Brain dump inbox");
        content.addView(button("+ Capture a thought",this::dump));
        JSONArray arr=store.inbox(); if(arr.length()==0) content.addView(label("Nothing captured yet.",15,MUTED));
        for(int i=arr.length()-1;i>=0;i--) { JSONObject j=arr.optJSONObject(i); if(j==null)continue;
            String note=j.optString("text"),id=j.optString("id");
            content.addView(label(note,17,TEXT));
            content.addView(button("Make recurring routine",()->editRoutine(null,note)));
            content.addView(button("Archive",()->{store.removeNote(id);changed();}));
        }
    }
}
