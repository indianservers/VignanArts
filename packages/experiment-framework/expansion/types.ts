import type {Model} from '../models';

export type ExpansionLab={
 studioId:number;
 name:string;
 category:string;
 objective:string;
 model:Model;
 spatial?:boolean;
};
