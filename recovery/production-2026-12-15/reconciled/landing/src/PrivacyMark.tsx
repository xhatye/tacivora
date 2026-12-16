// The public cascade already imports privacy-protection.css after landing-sources.css.

export default function PrivacyMark(){
 return <a className="privacy-mark" href="/confidentialite#protection-des-donnees" aria-label="Protection des données personnelles et droits RGPD"><span className="privacy-mark-ring" aria-hidden="true">{Array.from({length:12},(_,index)=>{const angle=(index*30-90)*Math.PI/180;return <img key={index} src="/brand/rgpd-star-3d.png" alt="" width={22} height={22} style={{left:`${50+39*Math.cos(angle)}%`,top:`${50+39*Math.sin(angle)}%`}}/>;})}</span><span className="privacy-mark-label">RGPD</span></a>;
}
