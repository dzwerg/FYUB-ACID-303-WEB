#include "dsp/rosic_Open303.h"
struct Voice:rosic::Open303 {
 void gate(int n,int a,int s){
  if(n<0) releaseNote(0);
  else if(s) slideToNote(n,a);
  else triggerNote(n,a);
 }
};
static Voice *v;
static double drive,level;
extern "C" {
void init(int rate){v=new Voice; v->setSampleRate(rate);v->setVolume(-9);}
void params(int wave,double cut,double res,double env,double decay,double accent,int acid,double vol){
 v->setWaveform(wave);v->setCutoff(cut);v->setResonance(res);v->setEnvMod(env);
 v->setDecay(decay);v->setAccent(accent);v->setSlideTime(acid?42:65);
 drive=acid?4:1;level=vol*.009;
}
void gate(int n,int a,int s){v->gate(n,a,s);}
double tick(){return level*tanh(drive*v->getSample());}
}
void* operator new(size_t n){return malloc(n);}
void* operator new[](size_t n){return malloc(n);}
void operator delete(void*p) noexcept{free(p);}
void operator delete[](void*p) noexcept{free(p);}
void operator delete(void*p,size_t) noexcept{free(p);}
void operator delete[](void*p,size_t) noexcept{free(p);}
