import {Component,type ReactNode} from 'react';
export class MatrixUpgradeBoundary extends Component<{children:ReactNode;onFallback:()=>void},{failed:boolean}>{
 state={failed:false};
 static getDerivedStateFromError(){return {failed:true}}
 render(){return this.state.failed?<div role="alert" className="mx-grid-fallback"><p>Le tableur n’est pas disponible dans ce navigateur.</p><button type="button" onClick={this.props.onFallback}>Revenir à la vue détaillée</button></div>:this.props.children}
}
