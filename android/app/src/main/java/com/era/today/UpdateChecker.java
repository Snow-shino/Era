package com.era.today;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.widget.Toast;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;
import org.json.JSONArray;

/** Read public GitHub release metadata only. Android's package installer retains signature checks. */
final class UpdateChecker {
    private static final String RELEASE="https://api.github.com/repos/Snow-shino/Era/releases/latest";
    private static final String PAGE="https://github.com/Snow-shino/Era/releases/latest";
    static void check(Activity activity, boolean manual) {
        android.content.SharedPreferences prefs=activity.getSharedPreferences("era_update",Context.MODE_PRIVATE);
        if(!manual && System.currentTimeMillis()-prefs.getLong("last",0)<86400000L)return;
        prefs.edit().putLong("last",System.currentTimeMillis()).apply();
        new Thread(()->{
            int version=0;boolean success=false;String download=null;HttpURLConnection conn=null;
            try {
                conn=(HttpURLConnection)new URL(RELEASE).openConnection();
                conn.setConnectTimeout(7000);conn.setReadTimeout(7000);conn.setRequestProperty("Accept","application/vnd.github+json");conn.setRequestProperty("User-Agent","Era-Android");
                if(conn.getResponseCode()==200) {
                    try(InputStream in=conn.getInputStream();ByteArrayOutputStream out=new ByteArrayOutputStream()){
                        byte[] buffer=new byte[4096];int n;while((n=in.read(buffer))!=-1){if(out.size()+n>1048576)throw new IOException("Response too large");out.write(buffer,0,n);}
                        JSONObject j=new JSONObject(out.toString("UTF-8"));String tag=j.optString("tag_name");
                        if(tag.matches("android-v[0-9]+")&&!j.optBoolean("draft")&&!j.optBoolean("prerelease")){
                            String expected="https://github.com/Snow-shino/Era/releases/download/"+tag+"/Era-Android.apk";
                            JSONArray assets=j.optJSONArray("assets");
                            if(assets!=null)for(int i=0;i<assets.length();i++){JSONObject a=assets.optJSONObject(i);if(a!=null&&expected.equals(a.optString("browser_download_url"))){version=Integer.parseInt(tag.substring(9));success=true;download=expected;break;}}
                        }
                    }
                }
            } catch(Exception ignored) {} finally {if(conn!=null)conn.disconnect();}
            final int latest=version;final boolean found=success;final String asset=download;
            activity.runOnUiThread(()->{
                if(activity.isFinishing()||activity.isDestroyed())return;
                int current=0;try{current=activity.getPackageManager().getPackageInfo(activity.getPackageName(),0).versionCode;}catch(Exception ignored){}
                if(found&&latest>current)new AlertDialog.Builder(activity).setTitle("Era update available")
                        .setMessage("Download the new version and open the APK to update in place. Android verifies the app signature; your data stays on your device.")
                        .setPositiveButton("Get update",(d,w)->open(activity,asset)).setNegativeButton("Later",null).show();
                else if(manual) {
                    if(found)Toast.makeText(activity,"Era is up to date",Toast.LENGTH_SHORT).show();
                    else new AlertDialog.Builder(activity).setTitle("No published update found").setMessage("Check the release page for available signed versions.").setPositiveButton("Releases",(d,w)->open(activity,PAGE)).setNegativeButton("Close",null).show();
                }
            });
        },"era-update-check").start();
    }
    private static void open(Activity activity,String url){try{activity.startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(url)));}catch(ActivityNotFoundException e){Toast.makeText(activity,"No browser available",Toast.LENGTH_SHORT).show();}}
}
